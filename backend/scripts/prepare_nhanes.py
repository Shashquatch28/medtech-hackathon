"""Build the biomarker training table from NHANES 2005-2008.

    python scripts/prepare_nhanes.py --data-dir ../data/nhanes --out ../data/risk.csv

Needs these public files from https://wwwn.cdc.gov/Nchs/Data/Nhanes/Public/<2005|2007>/DataFiles/,
each as <NAME>_D.xpt (2005-06) and <NAME>_E.xpt (2007-08):
DEMO DIQ GHB GLU BPX BIOPRO TCHOL TRIGLY BMX SMQ OPXRET

One row per participant with diabetes and a graded retinal photo. The label is ANY
retinopathy in the worse eye, which is a broader outcome than the image model's
"referable" (moderate or worse): there are too few referable cases here to train on.

NCHS allows this data to be used for statistical analysis and reporting only, with no
attempt to identify participants.
"""

import argparse
import sys
from pathlib import Path

import numpy as np
import pandas as pd

sys.path.insert(0, str(Path(__file__).resolve().parents[1]))

from dr.tabular import FEATURES  # noqa: E402

CYCLES = ("D", "E")
LABEL = "retinopathy"


def read(folder: Path, name: str, cycle: str) -> pd.DataFrame:
    table = pd.read_sas(folder / f"{name}_{cycle}.xpt", format="xport")
    # The SAS transport format turns an exact zero into a tiny number such as 5e-79.
    numbers = table.select_dtypes("number")
    table[numbers.columns] = numbers.mask(numbers.abs() < 1e-30, 0.0)
    return table.set_index("SEQN")


def egfr_ckd_epi_2021(creatinine: pd.Series, age: pd.Series, female: pd.Series) -> pd.Series:
    """Estimated GFR (mL/min/1.73m2) from serum creatinine in mg/dL, without a race term."""
    kappa = np.where(female, 0.7, 0.9)
    alpha = np.where(female, -0.241, -0.302)
    ratio = creatinine / kappa
    value = 142 * np.minimum(ratio, 1) ** alpha * np.maximum(ratio, 1) ** -1.200 * 0.9938**age
    return value * np.where(female, 1.012, 1.0)


def mean_pressure(table: pd.DataFrame, prefix: str) -> pd.Series:
    readings = table[[c for c in (f"{prefix}{i}" for i in range(1, 5)) if c in table.columns]]
    return readings.mask(readings == 0).mean(axis=1)  # a diastolic of 0 means "not heard"


def years_with_diabetes(age: pd.Series, told: pd.Series, age_told: pd.Series) -> pd.Series:
    """told: DIQ010 (1 = told they have diabetes). age_told: DID040."""
    onset = age_told.where(age_told <= 85)  # 777 and 999 are refused and don't know
    years = (age - onset).clip(lower=0)
    years = years.mask(age_told == 666, 0)  # diagnosed under one year of age
    # Not yet diagnosed, found here by HbA1c alone: no known years with diabetes.
    return years.mask(told != 1, 0)


def build_cycle(folder: Path, cycle: str) -> pd.DataFrame:
    parts = {
        name: read(folder, name, cycle)
        for name in (
            "DEMO", "DIQ", "GHB", "GLU", "BPX", "BIOPRO", "TCHOL", "TRIGLY", "BMX", "SMQ", "OPXRET",
        )
    }
    ids = parts["OPXRET"].index[parts["OPXRET"]["OPDURL4"].isin([1, 2, 3, 4])]
    p = {name: table.reindex(ids) for name, table in parts.items()}

    age = p["DEMO"]["RIDAGEYR"]
    female = p["DEMO"]["RIAGENDR"] == 2
    told = p["DIQ"]["DIQ010"]
    hba1c = p["GHB"]["LBXGH"]

    creatinine = p["BIOPRO"]["LBXSCR"]
    if cycle == "D":  # CDC's recommended calibration of 2005-06 creatinine
        creatinine = -0.016 + 0.978 * creatinine

    current = p["SMQ"]["SMQ040"].isin([1, 2])
    smoking_known = p["SMQ"]["SMQ020"].isin([1, 2])

    table = pd.DataFrame(
        {
            "age": age,
            "sex": np.where(female, "F", "M"),
            "diabetes_duration_years": years_with_diabetes(age, told, p["DIQ"]["DID040"]),
            "hba1c": hba1c,
            "fasting_glucose": p["GLU"]["LBXGLU"],
            "systolic_bp": mean_pressure(p["BPX"], "BPXSY"),
            "diastolic_bp": mean_pressure(p["BPX"], "BPXDI"),
            "total_cholesterol": p["TCHOL"]["LBXTC"],
            "triglycerides": p["TRIGLY"]["LBXTR"],
            "creatinine": creatinine,
            "egfr": egfr_ckd_epi_2021(creatinine, age, female),
            "bmi": p["BMX"]["BMXBMI"],
            "smoker": current.astype(float).where(smoking_known),
            "on_insulin": (p["DIQ"]["DIQ050"] == 1).astype(float),
            LABEL: (p["OPXRET"]["OPDURL4"] >= 2).astype(int),
        },
        index=ids,
    )
    # Diabetes as in the published NHANES retinopathy analysis: diagnosed, or HbA1c of 6.5%+.
    return table[(told == 1) | (hba1c >= 6.5)].assign(cycle=cycle)


def main() -> None:
    p = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawTextHelpFormatter)
    p.add_argument("--data-dir", type=Path, required=True)
    p.add_argument("--out", type=Path, required=True)
    args = p.parse_args()

    table = pd.concat([build_cycle(args.data_dir, c) for c in CYCLES], ignore_index=True)
    table.to_csv(args.out, index=False)
    print(f"{len(table)} participants, {int(table[LABEL].sum())} with retinopathy -> {args.out}")
    print("share missing:", table[FEATURES].isna().mean().round(2).to_dict())


if __name__ == "__main__":
    main()
