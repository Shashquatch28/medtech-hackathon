"""Turn a coarse activation map into an overlay aligned with the original photo."""

import base64

import cv2
import numpy as np

from .preprocess import Preprocessed

MAX_SIDE = 768
REGION_THRESHOLD = 0.6


def _project(cam: np.ndarray, pre: Preprocessed) -> np.ndarray:
    """Map the square-crop heatmap back onto the (downscaled) original frame."""
    height, width = pre.original_shape
    scale = min(1.0, MAX_SIDE / max(height, width))
    out_w, out_h = max(1, round(width * scale)), max(1, round(height * scale))
    side = max(1, round(pre.box.side * scale))
    x0, y0 = round(pre.box.x0 * scale), round(pre.box.y0 * scale)

    square = cv2.resize(cam.astype(np.float32), (side, side), interpolation=cv2.INTER_CUBIC)
    canvas = np.zeros((out_h, out_w), dtype=np.float32)
    cx0, cy0 = max(x0, 0), max(y0, 0)
    cx1, cy1 = min(x0 + side, out_w), min(y0 + side, out_h)
    canvas[cy0:cy1, cx0:cx1] = square[cy0 - y0 : cy1 - y0, cx0 - x0 : cx1 - x0]
    return np.clip(canvas, 0.0, 1.0)


def overlay_png(cam: np.ndarray, pre: Preprocessed) -> str:
    """Base64 RGBA PNG: transparent where the model paid no attention."""
    projected = _project(cam, pre)
    colored = cv2.applyColorMap((projected * 255).astype(np.uint8), cv2.COLORMAP_JET)
    rgba = np.dstack([colored, (np.sqrt(projected) * 230).astype(np.uint8)])  # BGRA for imencode
    ok, encoded = cv2.imencode(".png", rgba)
    if not ok:
        raise RuntimeError("could not encode heatmap")
    return base64.b64encode(encoded.tobytes()).decode("ascii")


def attention_regions(cam: np.ndarray, pre: Preprocessed, limit: int = 3) -> list[dict]:
    """Peaks of the heatmap as fractions of the original frame.

    These show where the model looked. They are not lesion classifications; that
    needs lesion-level labels such as IDRiD.
    """
    projected = _project(cam, pre)
    height, width = projected.shape
    mask = (projected >= REGION_THRESHOLD).astype(np.uint8)
    count, labels = cv2.connectedComponents(mask)
    regions = []
    for label in range(1, count):
        values = np.where(labels == label, projected, 0)
        y, x = np.unravel_index(int(values.argmax()), values.shape)
        regions.append(
            {
                "type": "attention_region",
                "confidence": round(float(values[y, x]), 2),
                "x": round(x / width, 3),
                "y": round(y / height, 3),
            }
        )
    return sorted(regions, key=lambda r: -r["confidence"])[:limit]
