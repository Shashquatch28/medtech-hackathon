"""Train the image model on APTOS 2019, then calibrate and report on held-out data.

    python scripts/train.py --data-dir ../data/aptos2019
"""

import argparse
import json
import time
from pathlib import Path

import numpy as np
import torch
from _common import run_mc
from sklearn.metrics import roc_auc_score
from torch import nn
from torch.utils.data import DataLoader

from dr import data, metrics
from dr.model import DRNet, load_checkpoint, pick_device, save_checkpoint
from dr.uncertainty import confidence, fit_temperature, sigmoid


def parse_args() -> argparse.Namespace:
    p = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawTextHelpFormatter)
    p.add_argument("--data-dir", type=Path, required=True, help="folder with train.csv")
    p.add_argument("--images-dir", type=Path, help="default: <data-dir>/train_images")
    p.add_argument("--cache-dir", type=Path, help="default: <data-dir>/cache_224")
    p.add_argument("--out", type=Path, default=Path("checkpoints/model.pt"))
    p.add_argument("--epochs", type=int, default=20)
    p.add_argument("--batch-size", type=int, default=32)
    p.add_argument("--lr", type=float, default=1e-4)
    p.add_argument("--patience", type=int, default=5)
    p.add_argument("--workers", type=int, default=4)
    p.add_argument("--device")
    p.add_argument("--passes", type=int, default=25)
    p.add_argument("--target-sensitivity", type=float, default=0.92)
    p.add_argument("--defer-rate", type=float, default=0.10, help="share of calib cases to defer")
    p.add_argument("--no-pretrained", action="store_true")
    p.add_argument("--limit", type=int, help="use only this many images (smoke test)")
    p.add_argument("--seed", type=int, default=42)
    return p.parse_args()


def class_weights(grades: np.ndarray) -> tuple[torch.Tensor, torch.Tensor]:
    counts = np.bincount(grades, minlength=5).astype(np.float32)
    severity = len(grades) / (5 * np.maximum(counts, 1))
    referable = int((grades >= 2).sum())
    pos_weight = (len(grades) - referable) / max(referable, 1)
    # sqrt keeps the rare grades from dominating the gradient.
    return torch.tensor(pos_weight, dtype=torch.float32), torch.from_numpy(np.sqrt(severity))


def main() -> None:
    args = parse_args()
    torch.manual_seed(args.seed)
    device = pick_device(args.device)
    print(f"device: {device}")

    frame = data.index_images(
        args.data_dir / "train.csv",
        args.images_dir or args.data_dir / "train_images",
        "id_code",
        "diagnosis",
    )
    frame = data.drop_duplicates(frame)
    if args.limit and args.limit < len(frame):
        frame = frame.groupby("grade").sample(frac=args.limit / len(frame), random_state=args.seed)
    frame = data.assign_splits(frame, args.seed)
    frame = data.build_cache(frame, args.cache_dir or args.data_dir / "cache_224")
    args.out.parent.mkdir(parents=True, exist_ok=True)
    frame[["id", "path", "grade", "split"]].to_csv(args.out.parent / "splits.csv", index=False)

    def loader(split: str, train: bool = False) -> DataLoader:
        return DataLoader(
            data.FundusDataset(frame[frame["split"] == split], train=train),
            batch_size=args.batch_size,
            shuffle=train,
            drop_last=bool(train and (frame["split"] == split).sum() > args.batch_size),
            num_workers=args.workers,
            persistent_workers=args.workers > 0,
        )

    loaders = {name: loader(name, train=name == "train") for name in data.SPLITS}

    model = DRNet(pretrained=not args.no_pretrained).to(device)
    pos_weight, severity_weight = class_weights(frame[frame["split"] == "train"]["grade"].to_numpy())
    binary_loss = nn.BCEWithLogitsLoss(pos_weight=pos_weight.to(device))
    severity_loss = nn.CrossEntropyLoss(weight=severity_weight.to(device))
    optimizer = torch.optim.AdamW(model.parameters(), lr=args.lr, weight_decay=1e-2)
    scheduler = torch.optim.lr_scheduler.CosineAnnealingLR(optimizer, args.epochs)

    amp = device.type in ("cuda", "xpu")
    amp_dtype = torch.float16 if device.type == "cuda" else torch.bfloat16
    scaler = torch.amp.GradScaler("cuda", enabled=device.type == "cuda")

    # Uncalibrated weights go to a side file, so an interrupted run never leaves a
    # checkpoint that the API would load.
    partial = args.out.with_suffix(".uncalibrated.pt")
    best_score, stale = -np.inf, 0
    for epoch in range(1, args.epochs + 1):
        model.train()
        started, total = time.time(), 0.0
        for images, grades in loaders["train"]:
            images, grades = images.to(device), grades.to(device)
            optimizer.zero_grad(set_to_none=True)
            with torch.autocast(device.type, dtype=amp_dtype, enabled=amp):
                binary, severity = model(images)
                loss = binary_loss(binary, (grades >= 2).float())
                loss = loss + 0.5 * severity_loss(severity, grades)
            scaler.scale(loss).backward()
            scaler.step(optimizer)
            scaler.update()
            total += loss.item()
        scheduler.step()

        logits, severity, grades = run_mc(model, loaders["val"], device, passes=1)
        model.eval()
        probability = sigmoid(logits[0])
        auroc = roc_auc_score(grades >= 2, probability)
        qwk = metrics.quadratic_weighted_kappa(grades, severity.argmax(1))
        score = (auroc + qwk) / 2
        print(
            f"epoch {epoch}: loss {total / max(len(loaders['train']), 1):.3f}  "
            f"val AUROC {auroc:.3f}  QWK {qwk:.3f}  ({time.time() - started:.0f}s)"
        )
        if score > best_score:
            best_score, stale = score, 0
            save_checkpoint(partial, model, {"temperature": 1.0, "threshold": 0.5})
        else:
            stale += 1
            if stale >= args.patience:
                print("early stop")
                break

    # Calibrate on `calib`, then report once on `test`.
    model, _ = load_checkpoint(partial, device)
    logits, _, grades = run_mc(model, loaders["calib"], device, args.passes)
    labels = (grades >= 2).astype(float)
    temperature = fit_temperature(logits.mean(0), labels)
    samples = sigmoid(logits / temperature)
    threshold = metrics.threshold_for_sensitivity(labels, samples.mean(0), args.target_sensitivity)
    defer_below = float(np.quantile(confidence(samples, threshold), args.defer_rate))
    meta = {
        "temperature": float(temperature),
        "threshold": float(threshold),
        "defer_below": defer_below,
    }
    save_checkpoint(args.out, model, meta)
    partial.unlink()

    logits, severity, grades = run_mc(model, loaders["test"], device, args.passes)
    samples = sigmoid(logits / temperature)
    results = metrics.report(
        grades, samples.mean(0), severity.argmax(1), confidence(samples, threshold), threshold
    )
    report_path = args.out.parent / "test_report.json"
    report_path.write_text(json.dumps(meta | results, indent=2))
    print(
        f"\ntest sensitivity {results['sensitivity']:.3f} (target >= 0.90)  "
        f"specificity {results['specificity']:.3f}  AUROC {results['auroc']}\n"
        f"saved {args.out} and {report_path}"
    )


if __name__ == "__main__":
    main()
