"""Shared inference loop so training, calibration and evaluation match serving."""

import sys
from pathlib import Path

import numpy as np

sys.path.insert(0, str(Path(__file__).resolve().parents[1]))

from dr.model import mc_dropout  # noqa: E402


def run_mc(model, loader, device, passes: int) -> tuple[np.ndarray, np.ndarray, np.ndarray]:
    """Return logits (passes, n), severity probabilities (n, 5) and grades (n,)."""
    logits, severity, grades = [], [], []
    for images, batch_grades in loader:
        batch_logits, batch_severity = mc_dropout(model, images.to(device), passes)
        logits.append(batch_logits)
        severity.append(batch_severity)
        grades.append(batch_grades.numpy())
    return np.concatenate(logits, axis=1), np.concatenate(severity), np.concatenate(grades)
