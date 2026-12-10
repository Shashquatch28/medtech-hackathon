"""The one interface the service uses to ask "what does the image say?"."""

import hashlib
import threading
from dataclasses import dataclass
from pathlib import Path
from typing import Protocol

import numpy as np

from .preprocess import normalize
from .uncertainty import logit, sigmoid


@dataclass(frozen=True)
class Prediction:
    prob_samples: np.ndarray  # calibrated referable probability, one per MC pass
    severity_probs: np.ndarray  # 5 classes
    cam: np.ndarray  # coarse heatmap in [0, 1]
    threshold: float
    defer_below: float


class Predictor(Protocol):
    mode: str

    def predict(self, image: np.ndarray) -> Prediction: ...


class ModelPredictor:
    mode = "model"

    def __init__(self, checkpoint: Path, passes: int = 25, device: str | None = None):
        from . import model as dr_model

        self.device = dr_model.pick_device(device)
        self.model, self.meta = dr_model.load_checkpoint(checkpoint, self.device)
        self.passes = passes
        self._lock = threading.Lock()  # dropout is toggled in place, so one request at a time

    def predict(self, image: np.ndarray) -> Prediction:
        import torch

        from .gradcam import grad_cam_pp
        from .model import mc_dropout

        batch = torch.from_numpy(normalize(image))[None].to(self.device)
        with self._lock:
            logits, severity = mc_dropout(self.model, batch, self.passes)
            cam = grad_cam_pp(self.model, batch)
        return Prediction(
            prob_samples=sigmoid(logits[:, 0] / self.meta.get("temperature", 1.0)),
            severity_probs=severity[0],
            cam=cam,
            threshold=self.meta.get("threshold", 0.5),
            defer_below=self.meta.get("defer_below", 0.7),
        )


class DemoPredictor:
    """Made-up but repeatable output so the app can be exercised without a trained model.

    Nothing here looks at pathology. The service labels every result "demo".
    """

    mode = "demo"

    def __init__(self, passes: int = 25):
        self.passes = passes

    def predict(self, image: np.ndarray) -> Prediction:
        seed = int.from_bytes(hashlib.sha256(image.tobytes()).digest()[:8], "big")
        rng = np.random.default_rng(seed)
        probability = rng.uniform(0.05, 0.95)
        samples = sigmoid(logit(probability) + rng.normal(0, 0.25, self.passes))

        grade = int(rng.integers(2, 5)) if probability >= 0.5 else int(rng.integers(0, 2))
        severity = np.full(5, 0.05)
        severity[grade] = 0.8

        yy, xx = np.mgrid[0:14, 0:14]
        cy, cx = rng.uniform(4, 10, size=2)
        cam = np.exp(-((yy - cy) ** 2 + (xx - cx) ** 2) / 6.0)
        return Prediction(samples, severity, cam / cam.max(), threshold=0.5, defer_below=0.7)
