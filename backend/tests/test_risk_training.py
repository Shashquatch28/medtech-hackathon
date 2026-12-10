"""The data preparation and training choices behind the biomarker risk model."""

import sys
from pathlib import Path

import numpy as np
import pandas as pd

sys.path.insert(0, str(Path(__file__).resolve().parents[1] / "scripts"))

from prepare_nhanes import egfr_ckd_epi_2021, mean_pressure, years_with_diabetes  # noqa: E402
from train_risk import PARAMS, with_blanks  # noqa: E402

from dr.tabular import FEATURES  # noqa: E402


def test_egfr_matches_the_published_equation():
    got = egfr_ckd_epi_2021(
        pd.Series([1.0, 0.7]), pd.Series([50.0, 50.0]), pd.Series([False, True])
    )
    np.testing.assert_allclose(got, [91.7, 105.3], atol=0.1)


def test_years_with_diabetes():
    age = pd.Series([60.0, 60.0, 60.0, 60.0])
    told = pd.Series([1, 1, 1, 2])
    age_told = pd.Series([50.0, 666.0, 999.0, np.nan])  # known, under 1 year, don't know, never told
    np.testing.assert_array_equal(years_with_diabetes(age, told, age_told), [10, 0, np.nan, 0])


def test_unheard_diastolic_is_not_averaged_in():
    table = pd.DataFrame({"BPXDI1": [0.0], "BPXDI2": [80.0]})
    assert mean_pressure(table, "BPXDI").iloc[0] == 80


def test_blanks_are_added_without_changing_the_original_rows():
    x, y = np.ones((50, len(FEATURES)), np.float32), np.arange(50) % 2
    xs, ys = with_blanks(x, y, 3)
    assert xs.shape == (200, len(FEATURES))
    np.testing.assert_array_equal(xs[:50], x)
    np.testing.assert_array_equal(ys, np.tile(y, 4))
    assert 0.2 < np.isnan(xs[50:]).mean() < 0.8


def test_modifiable_readings_may_only_raise_risk():
    constraints = dict(zip(FEATURES, PARAMS["monotone_constraints"].strip("()").split(",")))
    assert constraints["hba1c"] == constraints["triglycerides"] == "1"
    assert constraints["egfr"] == constraints["age"] == "0"
