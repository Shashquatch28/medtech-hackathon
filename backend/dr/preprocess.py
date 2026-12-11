"""Fundus preprocessing (circular crop + Ben Graham).

Training and serving must both go through `preprocess` so the model never sees
a different pipeline at inference time.
"""

from dataclasses import dataclass

import cv2
import numpy as np

INPUT_SIZE = 224
MAX_PIXELS = 40_000_000
IMAGENET_MEAN = np.array([0.485, 0.456, 0.406], dtype=np.float32)
IMAGENET_STD = np.array([0.229, 0.224, 0.225], dtype=np.float32)


@dataclass(frozen=True)
class CropBox:
    """Square around the retina in original pixel coordinates (may extend past the edges)."""

    x0: int
    y0: int
    side: int


@dataclass(frozen=True)
class Preprocessed:
    image: np.ndarray  # RGB uint8, size x size
    box: CropBox
    original_shape: tuple[int, int]


def decode_image(data: bytes) -> np.ndarray:
    """Decode image bytes to RGB uint8. Raises ValueError for anything unreadable."""
    buffer = np.frombuffer(data, dtype=np.uint8)
    bgr = cv2.imdecode(buffer, cv2.IMREAD_COLOR) if buffer.size else None
    if bgr is None:
        raise ValueError("not a decodable image")
    if bgr.shape[0] * bgr.shape[1] > MAX_PIXELS:
        raise ValueError("image has too many pixels")
    return cv2.cvtColor(bgr, cv2.COLOR_BGR2RGB)


def retina_mask(rgb: np.ndarray, threshold: int = 10) -> np.ndarray:
    """Boolean mask of the largest non-black region."""
    gray = cv2.cvtColor(rgb, cv2.COLOR_RGB2GRAY)
    binary = (gray > threshold).astype(np.uint8)
    kernel = cv2.getStructuringElement(cv2.MORPH_ELLIPSE, (5, 5))
    binary = cv2.morphologyEx(binary, cv2.MORPH_OPEN, kernel)
    count, labels, stats, _ = cv2.connectedComponentsWithStats(binary)
    if count <= 1:
        return np.zeros(gray.shape, dtype=bool)
    largest = 1 + int(np.argmax(stats[1:, cv2.CC_STAT_AREA]))
    return labels == largest


def crop_square(rgb: np.ndarray, mask: np.ndarray) -> tuple[np.ndarray, np.ndarray, CropBox]:
    """Crop to the retina's bounding square, padding with black where it leaves the image."""
    height, width = mask.shape
    if mask.any():
        ys, xs = np.nonzero(mask)
        left, right, top, bottom = xs.min(), xs.max() + 1, ys.min(), ys.max() + 1
    else:
        left, right, top, bottom = 0, width, 0, height
    side = int(max(right - left, bottom - top))
    box = CropBox(int((left + right - side) // 2), int((top + bottom - side) // 2), side)

    square = np.zeros((side, side, 3), dtype=np.uint8)
    square_mask = np.zeros((side, side), dtype=bool)
    sx0, sy0 = max(box.x0, 0), max(box.y0, 0)
    sx1, sy1 = min(box.x0 + side, width), min(box.y0 + side, height)
    dx0, dy0 = sx0 - box.x0, sy0 - box.y0
    square[dy0 : dy0 + sy1 - sy0, dx0 : dx0 + sx1 - sx0] = rgb[sy0:sy1, sx0:sx1]
    square_mask[dy0 : dy0 + sy1 - sy0, dx0 : dx0 + sx1 - sx0] = mask[sy0:sy1, sx0:sx1]
    return square, square_mask, box


def ben_graham(rgb: np.ndarray, mask: np.ndarray) -> np.ndarray:
    """Subtract the local average colour and blank everything outside the retina."""
    sigma = rgb.shape[0] / 30
    blurred = cv2.GaussianBlur(rgb, (0, 0), sigma)
    enhanced = cv2.addWeighted(rgb, 4, blurred, -4, 128)
    # Erode the mask: the rim of the retina turns into a bright ring after subtraction.
    margin = max(3, int(rgb.shape[0] * 0.05) | 1)
    kernel = cv2.getStructuringElement(cv2.MORPH_ELLIPSE, (margin, margin))
    inner = cv2.erode(mask.astype(np.uint8), kernel, borderValue=0).astype(bool)
    enhanced[~inner] = 128
    return enhanced


def preprocess(rgb: np.ndarray, size: int = INPUT_SIZE) -> Preprocessed:
    square, square_mask, box = crop_square(rgb, retina_mask(rgb))
    interpolation = cv2.INTER_AREA if box.side > size else cv2.INTER_LINEAR
    small = cv2.resize(square, (size, size), interpolation=interpolation)
    small_mask = cv2.resize(
        square_mask.astype(np.uint8), (size, size), interpolation=cv2.INTER_NEAREST
    ).astype(bool)
    return Preprocessed(ben_graham(small, small_mask), box, rgb.shape[:2])


def normalize(image: np.ndarray) -> np.ndarray:
    """uint8 HWC to ImageNet-normalised float32 CHW."""
    scaled = (image.astype(np.float32) / 255.0 - IMAGENET_MEAN) / IMAGENET_STD
    return scaled.transpose(2, 0, 1).copy()
