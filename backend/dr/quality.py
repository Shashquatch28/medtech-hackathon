"""Heuristic image-quality gate (feature 5).

The thresholds are starting values from drawn images and four sample photos. Tune them on
real captures with `scripts/calibrate_quality.py` before trusting the gate.
"""

from dataclasses import dataclass

import cv2
import numpy as np

from .preprocess import crop_square, retina_mask

ANALYSIS_SIZE = 512


@dataclass(frozen=True)
class Thresholds:
    # Laplacian variance of the green channel. The bundled sample photos measure 6-22 when
    # sharp and 0.9 when blurred.
    min_sharpness: float = 3.0
    min_brightness: float = 40.0
    max_brightness: float = 190.0
    max_saturated_fraction: float = 0.15
    min_fill: float = 0.55  # retina area / bounding square (a full disc is 0.785)
    min_coverage: float = 0.20  # retina area / whole frame
    min_side: int = 224
    min_red_blue_ratio: float = 1.15


@dataclass(frozen=True)
class QualityResult:
    gradable: bool
    quality_score: float
    issues: list[str]


def measure(rgb: np.ndarray) -> dict[str, float]:
    mask = retina_mask(rgb)
    height, width = mask.shape
    metrics = {"side": float(min(height, width)), "coverage": float(mask.mean())}
    if not mask.any():
        return metrics | {
            "fill": 0.0,
            "sharpness": 0.0,
            "brightness": 0.0,
            "saturated": 0.0,
            "red_blue": 0.0,
        }

    square, square_mask, box = crop_square(rgb, mask)
    metrics["fill"] = float(mask.sum()) / (box.side**2)

    size = (ANALYSIS_SIZE, ANALYSIS_SIZE)
    square = cv2.resize(square, size, interpolation=cv2.INTER_AREA)
    small_mask = cv2.resize(square_mask.astype(np.uint8), size, interpolation=cv2.INTER_NEAREST)
    # Stay away from the rim, whose hard edge would otherwise read as "sharp".
    inner = cv2.erode(small_mask, np.ones((21, 21), np.uint8), borderValue=0).astype(bool)
    if not inner.any():
        inner = small_mask.astype(bool)

    green = cv2.medianBlur(square[:, :, 1], 3)
    gray = cv2.cvtColor(square, cv2.COLOR_RGB2GRAY)
    metrics["sharpness"] = float(cv2.Laplacian(green, cv2.CV_64F)[inner].var())
    metrics["brightness"] = float(gray[inner].mean())
    metrics["saturated"] = float((gray[inner] > 245).mean())
    metrics["red_blue"] = float(square[:, :, 0][inner].mean() / (square[:, :, 2][inner].mean() + 1.0))
    return metrics


def _score_above(value: float, minimum: float) -> float:
    """0.5 exactly at the minimum, 1.0 at twice the minimum."""
    return float(np.clip(value / (2 * minimum), 0.0, 1.0))


def _score_below(value: float, maximum: float, worst: float) -> float:
    """0.5 exactly at the maximum, falling to 0 at `worst`."""
    if value <= maximum:
        return float(1.0 - 0.5 * value / maximum)
    return float(np.clip(0.5 * (worst - value) / (worst - maximum), 0.0, 0.5))


def assess(rgb: np.ndarray, thresholds: Thresholds = Thresholds()) -> QualityResult:
    m = measure(rgb)
    t = thresholds
    if m["coverage"] == 0.0:
        return QualityResult(False, 0.0, ["no_retina_detected"])

    checks = [
        ("low_resolution", m["side"] < t.min_side, _score_above(m["side"], t.min_side)),
        ("blur", m["sharpness"] < t.min_sharpness, _score_above(m["sharpness"], t.min_sharpness)),
        (
            "low_illumination",
            m["brightness"] < t.min_brightness,
            _score_above(m["brightness"], t.min_brightness),
        ),
        (
            "overexposed",
            m["brightness"] > t.max_brightness or m["saturated"] > t.max_saturated_fraction,
            min(
                _score_below(m["brightness"], t.max_brightness, 255.0),
                _score_below(m["saturated"], t.max_saturated_fraction, 1.0),
            ),
        ),
        (
            "field_of_view",
            m["fill"] < t.min_fill or m["coverage"] < t.min_coverage,
            min(
                _score_above(m["fill"], t.min_fill),
                _score_above(m["coverage"], t.min_coverage),
            ),
        ),
        (
            "not_fundus_like",
            m["red_blue"] < t.min_red_blue_ratio,
            _score_above(m["red_blue"], t.min_red_blue_ratio),
        ),
    ]
    issues = [name for name, failed, _ in checks if failed]
    score = min(score for _, _, score in checks)
    return QualityResult(not issues, round(score, 2), issues)
