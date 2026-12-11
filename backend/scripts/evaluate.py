"""Evaluate a trained checkpoint on a labelled set, e.g. Messidor-2.

    python scripts/evaluate.py --csv ../data/messidor2/messidor_data.csv \
        --images-dir ../data/messidor2/images
"""

import argparse
import json
from pathlib import Path

import matplotlib

matplotlib.use("Agg")
import matplotlib.pyplot as plt
from _common import run_mc
from torch.utils.data import DataLoader

from dr import data, metrics
from dr.model import load_checkpoint, pick_device
from dr.uncertainty import confidence, sigmoid


def plot(results: dict, out_dir: Path) -> None:
    fig, (left, right) = plt.subplots(1, 2, figsize=(10, 4.2))
    left.plot([0, 1], [0, 1], "--", color="#888", label="perfect")
    left.plot(
        [b["mean_predicted"] for b in results["reliability"]],
        [b["observed_rate"] for b in results["reliability"]],
        "o-",
        label="model",
    )
    left.set(title=f"Reliability (ECE {results['ece']:.3f})", xlabel="predicted", ylabel="observed")
    left.legend()
    curve = results["accuracy_rejection"]
    right.plot([c["coverage"] for c in curve], [c["accuracy"] for c in curve], "o-")
    right.set(title="Accuracy vs coverage", xlabel="share of cases kept", ylabel="accuracy")
    right.invert_xaxis()
    fig.tight_layout()
    fig.savefig(out_dir / "curves.png", dpi=150)


def main() -> None:
    p = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawTextHelpFormatter)
    p.add_argument("--checkpoint", type=Path, default=Path("checkpoints/model.pt"))
    p.add_argument("--csv", type=Path, required=True)
    p.add_argument("--images-dir", type=Path, required=True)
    p.add_argument("--id-col", default="image_id")
    p.add_argument("--label-col", default="adjudicated_dr_grade")
    p.add_argument("--ext", default=".png", help="added to ids that have no extension")
    p.add_argument("--out-dir", type=Path, default=Path("outputs/eval"))
    p.add_argument("--passes", type=int, default=25)
    p.add_argument("--batch-size", type=int, default=32)
    p.add_argument("--workers", type=int, default=4)
    p.add_argument("--device")
    args = p.parse_args()

    device = pick_device(args.device)
    model, meta = load_checkpoint(args.checkpoint, device)
    frame = data.index_images(args.csv, args.images_dir, args.id_col, args.label_col, args.ext)
    args.out_dir.mkdir(parents=True, exist_ok=True)
    frame = data.build_cache(frame, args.out_dir / "cache")
    loader = DataLoader(
        data.FundusDataset(frame), batch_size=args.batch_size, num_workers=args.workers
    )

    logits, severity, grades = run_mc(model, loader, device, args.passes)
    samples = sigmoid(logits / meta.get("temperature", 1.0))
    threshold = meta.get("threshold", 0.5)
    results = metrics.report(
        grades, samples.mean(0), severity.argmax(1), confidence(samples, threshold), threshold
    )
    (args.out_dir / "report.json").write_text(json.dumps(results, indent=2))
    plot(results, args.out_dir)
    summary = {k: v for k, v in results.items() if k not in ("reliability", "accuracy_rejection")}
    print(json.dumps(summary, indent=2))


if __name__ == "__main__":
    main()
