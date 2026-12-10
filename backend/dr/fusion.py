"""Late fusion of the image and biomarker probabilities (feature 3).

Fitting a stacker needs patients with BOTH a fundus image and biomarkers. Until
such paired records exist the weights below are an assumption, not a fit, and
every response says so through `fusion_fitted`.
"""

import json
from dataclasses import asdict, dataclass
from pathlib import Path

import numpy as np

from .uncertainty import logit, sigmoid


@dataclass
class Fusion:
    intercept: float = 0.0
    image_weight: float = 0.7
    biomarker_weight: float = 0.3
    fitted: bool = False
    moderate_from: float = 0.33
    high_from: float = 0.66

    def fuse(self, image_prob: float, biomarker_prob: float | None) -> float:
        if biomarker_prob is None:
            return float(image_prob)
        z = (
            self.intercept
            + self.image_weight * logit(image_prob)
            + self.biomarker_weight * logit(biomarker_prob)
        )
        return float(sigmoid(z))

    def band(self, score: float, referable: bool) -> str:
        if score >= self.high_from:
            return "high"
        # Good biomarkers must never make a referable retina read as low risk.
        if score >= self.moderate_from or referable:
            return "moderate"
        return "low"

    def fit(self, image_probs: np.ndarray, biomarker_probs: np.ndarray, labels: np.ndarray) -> None:
        from sklearn.linear_model import LogisticRegression

        x = np.column_stack([logit(image_probs), logit(biomarker_probs)])
        model = LogisticRegression().fit(x, labels)
        self.intercept = float(model.intercept_[0])
        self.image_weight, self.biomarker_weight = (float(w) for w in model.coef_[0])
        self.fitted = True

    def save(self, path: Path) -> None:
        Path(path).write_text(json.dumps(asdict(self), indent=2))

    @classmethod
    def load(cls, path: Path | None) -> "Fusion":
        if path and Path(path).exists():
            return cls(**json.loads(Path(path).read_text()))
        return cls()
