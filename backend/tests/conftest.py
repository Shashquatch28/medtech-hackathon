import sys
from pathlib import Path

import cv2
import numpy as np
import pytest

BACKEND = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(BACKEND))


def synthetic_fundus(width: int = 900, height: int = 700, seed: int = 0) -> np.ndarray:
    """A drawn retina-like RGB image: orange disc, vessels, optic disc, grain."""
    rng = np.random.default_rng(seed)
    image = np.zeros((height, width, 3), dtype=np.uint8)
    center, radius = (width // 2, height // 2), int(min(width, height) * 0.47)
    cv2.circle(image, center, radius, (165, 78, 38), -1)
    for _ in range(40):
        points = [np.array(center) + rng.integers(-radius // 2, radius // 2, 2)]
        for _ in range(4):
            points.append(points[-1] + rng.integers(-radius // 5, radius // 5, 2))
        cv2.polylines(image, [np.array(points, np.int32)], False, (105, 35, 25), 3)
    cv2.circle(image, (center[0] + radius // 2, center[1]), radius // 9, (235, 200, 120), -1)
    inside = image.sum(axis=2) > 0
    grain = rng.normal(0, 6, image.shape)
    image[inside] = np.clip(image[inside] + grain[inside], 0, 255).astype(np.uint8)
    return image


def png_bytes(rgb: np.ndarray) -> bytes:
    ok, encoded = cv2.imencode(".png", cv2.cvtColor(rgb, cv2.COLOR_RGB2BGR))
    assert ok
    return encoded.tobytes()


@pytest.fixture
def fundus() -> np.ndarray:
    return synthetic_fundus()
