"""Train the biomarker risk model (XGBoost) from any tabular DR dataset.

Rename the dataset's columns to the biomarker field names (or pass --rename);
absent fields are treated as missing, which XGBoost handles natively.

    python scripts/train_risk.py --csv ../data/risk.csv --label retinopathy \
        --rename "{\"HbA1c\": \"hba1c\", \"SBP\": \"systolic_bp\"}"
"""

import argparse
import json
import sys
from pathlib import Path

import numpy as np
import pandas as pd
import xgboost as xgb
from sklearn.metrics import roc_auc_score
from sklearn.model_selection import StratifiedKFold

sys.path.insert(0, str(Path(__file__).resolve().parents[1]))

from dr.tabular import FEATURES, MODIFIABLE, encode  # noqa: E402

PARAMS = {
    "objective": "binary:logistic",
    "eval_metric": "auc",
    "max_depth": 3,
    "eta": 0.03,
    "subsample": 0.8,
    "colsample_bytree": 0.8,
    "min_child_weight": 5,
}
# Predicted risk may only rise with these. Without it, the app's what-if view can show
# risk going UP when a reading improves: small cross-sectional data has such quirks
# (people already on treatment, thinner patients with longer disease).
RISK_RISES_WITH = MODIFIABLE | {"diabetes_duration_years", "on_insulin"}
PARAMS["monotone_constraints"] = "(" + ",".join(str(int(f in RISK_RISES_WITH)) for f in FEATURES) + ")"


def with_blanks(x: np.ndarray, y: np.ndarray, copies: int) -> tuple[np.ndarray, np.ndarray]:
    """Add copies of the rows with random fields blanked.

    Every field is optional in the app, but training data is nearly complete. Without
    this, what a blank means to the model is close to arbitrary.
    """
    rng = np.random.default_rng(0)
    extra = np.tile(x, (copies, 1))
    extra[rng.random(extra.shape) < rng.random((len(extra), 1))] = np.nan
    return np.concatenate([x, extra]), np.concatenate([y, np.tile(y, copies)])


def main() -> None:
    p = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawTextHelpFormatter)
    p.add_argument("--csv", type=Path, required=True)
    p.add_argument("--label", required=True, help="column with 0/1 DR outcome")
    p.add_argument("--rename", default="{}", help="JSON object: dataset column -> field name")
    p.add_argument("--rounds", type=int, default=150)
    p.add_argument("--blank-copies", type=int, default=4, help="see with_blanks()")
    p.add_argument("--out-dir", type=Path, default=Path("checkpoints"))
    args = p.parse_args()

    table = pd.read_csv(args.csv).rename(columns=json.loads(args.rename))
    table = table.dropna(subset=[args.label])
    present = [f for f in FEATURES if f in table.columns]
    if not present:
        raise SystemExit(f"no biomarker columns found; expected some of {FEATURES}")
    x = np.array(
        [
            [encode(None if pd.isna(row.get(f)) else row.get(f)) for f in FEATURES]
            for row in table.to_dict("records")
        ],
        dtype=np.float32,
    )
    y = table[args.label].astype(int).to_numpy()
    if set(np.unique(y)) != {0, 1}:
        raise SystemExit("--label must contain both 0 and 1 and nothing else")

    def fit(rows):
        xs, ys = with_blanks(x[rows], y[rows], args.blank_copies)
        return xgb.train(PARAMS, xgb.DMatrix(xs, label=ys, feature_names=FEATURES), args.rounds)

    scores = []
    # Blanked copies are made from the training rows only, so no patient is in both halves.
    for train, test in StratifiedKFold(5, shuffle=True, random_state=42).split(x, y):
        predicted = fit(train).predict(xgb.DMatrix(x[test], feature_names=FEATURES))
        scores.append(roc_auc_score(y[test], predicted))

    booster = fit(np.arange(len(y)))
    args.out_dir.mkdir(parents=True, exist_ok=True)
    booster.save_model(str(args.out_dir / "risk.json"))
    meta = {
        "features": FEATURES,
        "features_present": present,
        "n": int(len(y)),
        "cv_auroc_mean": float(np.mean(scores)),
        "cv_auroc_std": float(np.std(scores)),
    }
    (args.out_dir / "risk_meta.json").write_text(json.dumps(meta, indent=2))
    print(json.dumps(meta, indent=2))


if __name__ == "__main__":
    main()
