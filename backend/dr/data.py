"""Dataset indexing, de-duplication, splitting, caching and augmentation."""

import hashlib
from pathlib import Path

import cv2
import numpy as np
import pandas as pd
import torch
from sklearn.model_selection import train_test_split
from torch.utils.data import Dataset

from .preprocess import decode_image, normalize, preprocess

SPLITS = ("train", "val", "calib", "test")


def index_images(
    csv_path: Path, images_dir: Path, id_col: str, label_col: str, ext: str = ".png"
) -> pd.DataFrame:
    """Return columns id, path, grade for every labelled image that exists."""
    table = pd.read_csv(csv_path).dropna(subset=[id_col, label_col])
    images_dir = Path(images_dir)
    rows = []
    for image_id, grade in zip(table[id_col].astype(str), table[label_col]):
        name = image_id if Path(image_id).suffix else image_id + ext
        path = images_dir / name
        if path.exists():
            rows.append({"id": Path(name).stem, "path": str(path), "grade": int(grade)})
    if not rows:
        raise FileNotFoundError(f"no images from {csv_path} found in {images_dir}")
    if len(rows) < len(table):
        print(f"warning: {len(table) - len(rows)} labelled images are missing from {images_dir}")
    return pd.DataFrame(rows)


def drop_duplicates(frame: pd.DataFrame) -> pd.DataFrame:
    """Remove byte-identical images so one photo cannot sit in two splits.

    APTOS is known to contain repeats, some with contradicting grades; the
    contradicting groups are dropped entirely.
    """
    digests = [hashlib.md5(Path(p).read_bytes()).hexdigest() for p in frame["path"]]
    frame = frame.assign(digest=digests)
    conflicted = frame.groupby("digest")["grade"].transform("nunique") > 1
    cleaned = frame[~conflicted].drop_duplicates("digest")
    removed = len(frame) - len(cleaned)
    if removed:
        print(f"removed {removed} duplicate or conflicting images")
    return cleaned.drop(columns="digest").reset_index(drop=True)


def assign_splits(frame: pd.DataFrame, seed: int = 42) -> pd.DataFrame:
    """Stratified 70/10/10/10 train / val / calib / test."""
    train, rest = train_test_split(frame, test_size=0.3, stratify=frame["grade"], random_state=seed)
    val, rest = train_test_split(rest, test_size=2 / 3, stratify=rest["grade"], random_state=seed)
    calib, test = train_test_split(rest, test_size=0.5, stratify=rest["grade"], random_state=seed)
    parts = [part.assign(split=name) for name, part in zip(SPLITS, (train, val, calib, test))]
    return pd.concat(parts).reset_index(drop=True)


def build_cache(frame: pd.DataFrame, cache_dir: Path) -> pd.DataFrame:
    """Preprocess every image once; training then reads small PNGs."""
    cache_dir = Path(cache_dir)
    cache_dir.mkdir(parents=True, exist_ok=True)
    cached = []
    for i, (image_id, path) in enumerate(zip(frame["id"], frame["path"]), 1):
        target = cache_dir / f"{image_id}.png"
        if not target.exists():
            image = preprocess(decode_image(Path(path).read_bytes())).image
            ok, encoded = cv2.imencode(".png", cv2.cvtColor(image, cv2.COLOR_RGB2BGR))
            if not ok:
                raise RuntimeError(f"could not encode {path}")
            target.write_bytes(encoded.tobytes())
        cached.append(str(target))
        if i % 250 == 0:
            print(f"preprocessed {i}/{len(frame)}")
    return frame.assign(cache=cached)


def augment(image: np.ndarray, rng: np.random.Generator) -> np.ndarray:
    """Flips, rotation and mild brightness/contrast. No hue shifts: colour is signal."""
    if rng.random() < 0.5:
        image = image[:, ::-1]
    if rng.random() < 0.5:
        image = image[::-1]
    size = image.shape[0]
    rotation = cv2.getRotationMatrix2D((size / 2, size / 2), rng.uniform(0, 360), 1.0)
    image = cv2.warpAffine(
        np.ascontiguousarray(image), rotation, (size, size), borderValue=(128, 128, 128)
    )
    contrast, brightness = rng.uniform(0.9, 1.1), rng.uniform(-10, 10)
    return np.clip((image.astype(np.float32) - 128) * contrast + 128 + brightness, 0, 255).astype(
        np.uint8
    )


class FundusDataset(Dataset):
    def __init__(self, frame: pd.DataFrame, train: bool = False):
        self.paths = frame["cache"].tolist()
        self.grades = frame["grade"].tolist()
        self.train = train

    def __len__(self) -> int:
        return len(self.paths)

    def __getitem__(self, index: int):
        image = decode_image(Path(self.paths[index]).read_bytes())
        if self.train:
            # torch seeds differ per worker and epoch, unlike a stored NumPy generator.
            rng = np.random.default_rng(int(torch.randint(0, 2**31, (1,)).item()))
            image = augment(image, rng)
        return torch.from_numpy(normalize(image)), self.grades[index]
