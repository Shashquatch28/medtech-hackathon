import base64
from pathlib import Path

import cv2
import numpy as np
import pytest
from conftest import png_bytes, synthetic_fundus

from dr import heatmap, metrics, tabular, uncertainty
from dr.fusion import Fusion
from dr.preprocess import decode_image, preprocess
from dr.quality import assess


def test_preprocess_crops_retina_and_blanks_background(fundus):
    pre = preprocess(fundus)
    assert pre.image.shape == (224, 224, 3)
    assert abs(pre.box.side - 658) <= 6  # diameter of the drawn disc
    assert (pre.image[0, 0] == 128).all()


def test_decode_rejects_garbage():
    with pytest.raises(ValueError):
        decode_image(b"not an image")
    with pytest.raises(ValueError):
        decode_image(b"")


def test_quality_accepts_a_sharp_fundus(fundus):
    result = assess(fundus)
    assert result.gradable, result.issues
    assert result.quality_score >= 0.5


@pytest.mark.parametrize(
    "damage, issue",
    [
        (lambda i: cv2.GaussianBlur(i, (0, 0), 8), "blur"),
        (lambda i: (i * 0.2).astype(np.uint8), "low_illumination"),
        (lambda i: np.where(i > 0, 255, 0).astype(np.uint8), "overexposed"),
        (lambda i: i[:, :, ::-1].copy(), "not_fundus_like"),
        (lambda i: np.zeros_like(i), "no_retina_detected"),
        (lambda i: i * (np.arange(i.shape[1])[None, :, None] > i.shape[1] // 2).astype(np.uint8),
         "field_of_view"),
    ],
)
def test_quality_flags_damage(fundus, damage, issue):
    result = assess(damage(fundus))
    assert not result.gradable
    assert issue in result.issues
    assert result.quality_score <= 0.5


def test_heatmap_lines_up_with_a_wide_original():
    image = synthetic_fundus(1200, 700)
    pre = preprocess(image)
    cam = np.zeros((7, 7))
    cam[3, 3] = 1.0  # centre of the retina
    png = base64.b64decode(heatmap.overlay_png(cam, pre))
    overlay = cv2.imdecode(np.frombuffer(png, np.uint8), cv2.IMREAD_UNCHANGED)
    height, width, channels = overlay.shape
    assert channels == 4
    assert width / height == pytest.approx(1200 / 700, abs=0.01)
    assert overlay[height // 2, width // 2, 3] > 150
    assert overlay[5, 5, 3] == 0
    (region,) = heatmap.attention_regions(cam, pre)
    assert region["x"] == pytest.approx(0.5, abs=0.05)
    assert region["y"] == pytest.approx(0.5, abs=0.05)


def test_threshold_meets_the_sensitivity_target():
    rng = np.random.default_rng(0)
    y = rng.integers(0, 2, 500)
    p = np.clip(y * 0.4 + rng.uniform(0, 0.6, 500), 0, 1)
    threshold = metrics.threshold_for_sensitivity(y, p, 0.92)
    sensitivity, _ = metrics.sensitivity_specificity(y, p, threshold)
    assert sensitivity >= 0.92


def test_metric_report_on_perfect_predictions():
    grade = np.array([0, 1, 2, 3, 4] * 4)
    probability = np.where(grade >= 2, 0.99, 0.01)
    result = metrics.report(grade, probability, grade, np.ones(20), 0.5)
    assert result["sensitivity"] == result["specificity"] == result["auroc"] == 1.0
    assert result["qwk"] == pytest.approx(1.0)
    assert result["ece"] == pytest.approx(0.01)


def test_rejection_raises_accuracy_when_confidence_is_informative():
    conf = np.linspace(0, 1, 100)
    curve = metrics.accuracy_rejection_curve(conf > 0.2, conf)
    assert curve[-1]["accuracy"] > curve[0]["accuracy"]


def test_temperature_scaling_softens_overconfident_logits():
    rng = np.random.default_rng(1)
    true_logit = rng.normal(0, 2, 5000)
    labels = (rng.random(5000) < uncertainty.sigmoid(true_logit)).astype(float)
    assert uncertainty.fit_temperature(true_logit * 3, labels) == pytest.approx(3.0, rel=0.1)


def test_confidence_and_defer_rules():
    sure = uncertainty.confidence(np.full(25, 0.95))
    unsure = uncertainty.confidence(np.linspace(0.3, 0.8, 25))
    assert sure == pytest.approx(0.95)
    assert unsure < 0.5
    # Confidence is measured from the decision threshold, not from 0.5.
    assert uncertainty.confidence(np.full(25, 0.3), threshold=0.3) == pytest.approx(0.5)
    assert uncertainty.defer_decision(0.4, True, 3, 0.7) == (True, "low_model_confidence")
    assert uncertainty.defer_decision(0.9, True, 1, 0.7) == (True, "head_disagreement")
    assert uncertainty.defer_decision(0.9, False, 1, 0.7) == (False, "")


def test_placeholder_risk_explanations_add_up():
    model = tabular.PlaceholderRiskModel()
    reference = model.predict({})
    patient = {"hba1c": 9.5, "systolic_bp": 160, "egfr": 100, "age": 60}
    factors = model.explain(patient)
    assert factors[0]["factor"] == "hba1c"
    total = sum(f["contribution"] for f in factors)
    assert reference + total == pytest.approx(model.predict(patient), abs=0.01)


def test_fusion_never_calls_a_referable_eye_low_risk():
    fusion = Fusion()
    assert fusion.fuse(0.8, None) == 0.8
    low = fusion.fuse(0.55, 0.01)
    assert low < fusion.moderate_from
    assert fusion.band(low, referable=True) == "moderate"
    assert fusion.band(low, referable=False) == "low"


def test_fusion_fit_and_reload(tmp_path):
    rng = np.random.default_rng(2)
    y = rng.integers(0, 2, 300)
    image = np.clip(0.2 + 0.6 * y + rng.normal(0, 0.2, 300), 0.01, 0.99)
    bio = np.clip(0.4 + 0.2 * y + rng.normal(0, 0.2, 300), 0.01, 0.99)
    fusion = Fusion()
    fusion.fit(image, bio, y)
    assert fusion.fitted and fusion.image_weight > 0
    fusion.save(tmp_path / "fusion.json")
    assert Fusion.load(tmp_path / "fusion.json") == fusion


def test_png_round_trip(fundus):
    assert (decode_image(png_bytes(fundus)) == fundus).all()


SAMPLES = Path(__file__).resolve().parents[2] / "frontend" / "public" / "samples"


@pytest.mark.parametrize(
    "name, gradable",
    [
        ("sample-npdr.jpg", True),
        ("sample-uncertain.jpg", True),
        ("sample-clean-retina.jpg", True),
        ("sample-blurry-dark.jpg", False),
    ],
)
def test_quality_on_the_web_app_sample_photos(name, gradable):
    result = assess(decode_image((SAMPLES / name).read_bytes()))
    assert result.gradable is gradable, result.issues
