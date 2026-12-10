"""Evaluation metrics from blueprint section 7."""

import math

import numpy as np
from sklearn.metrics import average_precision_score, cohen_kappa_score, roc_auc_score


def sensitivity_specificity(y: np.ndarray, p: np.ndarray, threshold: float) -> tuple[float, float]:
    y = np.asarray(y).astype(bool)
    predicted = np.asarray(p) >= threshold
    sensitivity = float(predicted[y].mean()) if y.any() else float("nan")
    specificity = float((~predicted[~y]).mean()) if (~y).any() else float("nan")
    return sensitivity, specificity


def threshold_for_sensitivity(y: np.ndarray, p: np.ndarray, target: float = 0.92) -> float:
    """Highest threshold that still catches at least `target` of the positives."""
    positives = np.sort(np.asarray(p)[np.asarray(y).astype(bool)])[::-1]
    if positives.size == 0:
        raise ValueError("no positive samples to choose a threshold from")
    needed = min(positives.size, math.ceil(target * positives.size - 1e-9))
    return float(positives[max(needed, 1) - 1])


def reliability_bins(y: np.ndarray, p: np.ndarray, bins: int = 10) -> list[dict]:
    y, p = np.asarray(y, dtype=float), np.asarray(p, dtype=float)
    index = np.minimum((p * bins).astype(int), bins - 1)
    out = []
    for b in range(bins):
        members = index == b
        if members.any():
            out.append(
                {
                    "mean_predicted": float(p[members].mean()),
                    "observed_rate": float(y[members].mean()),
                    "count": int(members.sum()),
                }
            )
    return out


def expected_calibration_error(y: np.ndarray, p: np.ndarray, bins: int = 10) -> float:
    total = len(p)
    return float(
        sum(
            b["count"] / total * abs(b["mean_predicted"] - b["observed_rate"])
            for b in reliability_bins(y, p, bins)
        )
    )


def accuracy_rejection_curve(correct: np.ndarray, conf: np.ndarray) -> list[dict]:
    """Accuracy on the retained cases as the least confident are deferred."""
    order = np.argsort(-np.asarray(conf), kind="stable")
    ranked = np.asarray(correct, dtype=float)[order]
    n = len(ranked)
    curve = []
    for coverage in np.linspace(1.0, 0.5, 11):
        kept = max(1, int(round(coverage * n)))
        curve.append({"coverage": float(coverage), "accuracy": float(ranked[:kept].mean())})
    return curve


def quadratic_weighted_kappa(y: np.ndarray, predicted: np.ndarray) -> float:
    return float(cohen_kappa_score(y, predicted, weights="quadratic", labels=[0, 1, 2, 3, 4]))


def report(
    grade: np.ndarray,
    probability: np.ndarray,
    severity: np.ndarray,
    conf: np.ndarray,
    threshold: float,
) -> dict:
    """Full metric set for one evaluation split. `grade` is the 0-4 ground truth."""
    grade = np.asarray(grade)
    y = (grade >= 2).astype(int)
    sensitivity, specificity = sensitivity_specificity(y, probability, threshold)
    both_classes = 0 < y.sum() < len(y)
    correct = (np.asarray(probability) >= threshold) == y.astype(bool)
    return {
        "n": int(len(y)),
        "n_referable": int(y.sum()),
        "threshold": float(threshold),
        "sensitivity": sensitivity,
        "specificity": specificity,
        "auroc": float(roc_auc_score(y, probability)) if both_classes else None,
        "pr_auc": float(average_precision_score(y, probability)) if both_classes else None,
        "qwk": quadratic_weighted_kappa(grade, severity),
        "ece": expected_calibration_error(y, probability),
        "reliability": reliability_bins(y, probability),
        "accuracy_rejection": accuracy_rejection_curve(correct, conf),
    }
