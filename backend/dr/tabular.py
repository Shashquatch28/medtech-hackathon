"""Biomarker risk model and per-factor explanations (features 3, 6, 7).

`scripts/train_risk.py` produces the trained XGBoost model, which predicts ANY
retinopathy (the image model predicts referable retinopathy). Until its files are in
the model folder, `PlaceholderRiskModel` stands in: its coefficients are hand-set for
UI development and are NOT clinically valid.
"""

import json
import math
from pathlib import Path

import numpy as np

FEATURES = [
    "age",
    "sex",
    "diabetes_duration_years",
    "hba1c",
    "fasting_glucose",
    "systolic_bp",
    "diastolic_bp",
    "total_cholesterol",
    "triglycerides",
    "creatinine",
    "egfr",
    "bmi",
    "smoker",
    "on_insulin",
]
MODIFIABLE = {
    "hba1c",
    "fasting_glucose",
    "systolic_bp",
    "diastolic_bp",
    "total_cholesterol",
    "triglycerides",
    "bmi",
    "smoker",
}


def encode(value) -> float:
    if value is None:
        return math.nan
    if isinstance(value, str):
        return {"M": 1.0, "F": 0.0}.get(value.upper(), math.nan)
    return float(value)


def to_vector(biomarkers: dict) -> np.ndarray:
    return np.array([encode(biomarkers.get(name)) for name in FEATURES], dtype=np.float32)


def has_biomarkers(biomarkers: dict | None) -> bool:
    return bool(biomarkers) and any(biomarkers.get(name) is not None for name in FEATURES)


def _sigmoid(x: float) -> float:
    return 1.0 / (1.0 + math.exp(-x))


def _in_probability_units(factors: dict[str, float], base: float, total: float) -> list[dict]:
    """Rescale log-odds contributions so they add up to the change in probability."""
    log_odds_change = sum(factors.values())
    if abs(log_odds_change) > 1e-9:
        scale = (_sigmoid(base + total) - _sigmoid(base)) / log_odds_change
    else:
        p = _sigmoid(base)
        scale = p * (1 - p)
    rows = [
        {
            "factor": name,
            "contribution": round(value * scale, 3),
            "direction": "increases" if value > 0 else "decreases",
        }
        for name, value in factors.items()
        if abs(value * scale) >= 0.005
    ]
    return sorted(rows, key=lambda r: -abs(r["contribution"]))


class PlaceholderRiskModel:
    name = "placeholder"
    _BASE = -0.85
    # feature: (log-odds per unit, reference value)
    _TERMS = {
        "diabetes_duration_years": (0.08, 10),
        "hba1c": (0.30, 7.0),
        "fasting_glucose": (0.004, 125),
        "systolic_bp": (0.015, 130),
        "diastolic_bp": (0.010, 80),
        "total_cholesterol": (0.002, 190),
        "triglycerides": (0.001, 150),
        "creatinine": (0.30, 1.0),
        "egfr": (-0.008, 90),
        "bmi": (0.02, 25),
        "smoker": (0.20, 0),
        "on_insulin": (0.40, 0),
    }

    def _contributions(self, biomarkers: dict) -> dict[str, float]:
        out = {}
        for name, (weight, reference) in self._TERMS.items():
            value = encode(biomarkers.get(name))
            if not math.isnan(value):
                out[name] = weight * (value - reference)
        return out

    def predict(self, biomarkers: dict) -> float:
        return _sigmoid(self._BASE + sum(self._contributions(biomarkers).values()))

    def explain(self, biomarkers: dict) -> list[dict]:
        factors = self._contributions(biomarkers)
        return _in_probability_units(factors, self._BASE, sum(factors.values()))


class XGBRiskModel:
    name = "trained"

    def __init__(self, model_path: Path):
        import xgboost as xgb

        self._xgb = xgb
        self.booster = xgb.Booster()
        self.booster.load_model(str(model_path))

    def _matrix(self, biomarkers: dict):
        return self._xgb.DMatrix(to_vector(biomarkers)[None], feature_names=FEATURES)

    def predict(self, biomarkers: dict) -> float:
        return float(self.booster.predict(self._matrix(biomarkers))[0])

    def explain(self, biomarkers: dict) -> list[dict]:
        # pred_contribs gives exact TreeSHAP values; the last column is the bias term.
        values = self.booster.predict(self._matrix(biomarkers), pred_contribs=True)[0]
        base = float(values[-1])
        total = float(np.sum(values[:-1]))
        # A missing value still gets a SHAP value; only report factors we were given.
        factors = {
            name: float(v)
            for name, v in zip(FEATURES, values[:-1])
            if biomarkers.get(name) is not None
        }
        return _in_probability_units(factors, base, total)


def load_risk_model(directory: Path | None):
    if directory:
        model_path, meta_path = Path(directory) / "risk.json", Path(directory) / "risk_meta.json"
        if model_path.exists():
            meta = json.loads(meta_path.read_text()) if meta_path.exists() else {}
            if meta.get("features", FEATURES) != FEATURES:
                raise ValueError(f"{model_path} was trained with a different feature list")
            return XGBRiskModel(model_path)
    return PlaceholderRiskModel()
