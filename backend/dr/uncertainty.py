"""Calibration and the defer protocol (feature 4)."""

import numpy as np
from scipy.optimize import minimize_scalar

EPS = 1e-7


def sigmoid(x: np.ndarray) -> np.ndarray:
    return 1.0 / (1.0 + np.exp(-np.clip(x, -50, 50)))


def logit(p: np.ndarray) -> np.ndarray:
    p = np.clip(p, EPS, 1 - EPS)
    return np.log(p / (1 - p))


def fit_temperature(logits: np.ndarray, labels: np.ndarray) -> float:
    """Temperature that minimises binary NLL on a held-out calibration split."""

    def nll(log_t: float) -> float:
        p = np.clip(sigmoid(logits / np.exp(log_t)), EPS, 1 - EPS)
        return float(-np.mean(labels * np.log(p) + (1 - labels) * np.log(1 - p)))

    result = minimize_scalar(nll, bounds=(-3.0, 3.0), method="bounded")
    return float(np.exp(result.x))


def confidence(samples: np.ndarray, threshold: float = 0.5) -> np.ndarray:
    """Confidence in the referable / not-referable call from MC-dropout samples.

    `samples` has shape (passes,) or (passes, images). Probabilities are first
    shifted in log-odds so the decision threshold sits at 0.5, then confidence is
    the winning side's mean probability minus two standard deviations.
    """
    shifted = sigmoid(logit(samples) - logit(np.asarray(threshold)))
    mean = shifted.mean(axis=0)
    return np.clip(np.maximum(mean, 1 - mean) - 2 * shifted.std(axis=0), 0.0, 1.0)


def defer_decision(
    conf: float, referable: bool, severity: int, defer_below: float
) -> tuple[bool, str]:
    if conf < defer_below:
        return True, "low_model_confidence"
    if referable != (severity >= 2):
        # The binary and severity heads contradict each other: do not pick one silently.
        return True, "head_disagreement"
    return False, ""
