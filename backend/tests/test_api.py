import base64

import numpy as np
import pytest
from conftest import png_bytes, synthetic_fundus
from fastapi.testclient import TestClient

from api.main import create_app
from api.service import Screenings
from dr.fusion import Fusion
from dr.predictor import DemoPredictor, Prediction
from dr.tabular import PlaceholderRiskModel

PATIENT = {"age": 58, "sex": "M", "hba1c": 8.4, "systolic_bp": 145, "smoker": False}


def client_for(predictor) -> TestClient:
    return TestClient(create_app(Screenings(predictor, PlaceholderRiskModel(), Fusion())))


@pytest.fixture
def client() -> TestClient:
    return client_for(DemoPredictor())


def encoded(image) -> str:
    return base64.b64encode(png_bytes(image)).decode()


def analyze(client, biomarkers=PATIENT):
    body = {"image": encoded(synthetic_fundus()), "biomarkers": biomarkers}
    response = client.post("/api/analyze", json=body)
    assert response.status_code == 200, response.text
    return response.json()


def test_quality_check(client):
    files = {"image": ("eye.png", png_bytes(synthetic_fundus()), "image/png")}
    body = client.post("/api/quality-check", files=files).json()
    assert body["gradable"] is True and body["issues"] == []
    bad = client.post("/api/quality-check", files={"image": ("x.png", b"junk", "image/png")})
    assert bad.status_code == 400


def test_analyze_history_and_report(client):
    result = analyze(client)
    assert result["mode"] == "demo"
    assert result["risk"]["biomarker_model"] == "placeholder"
    assert result["risk"]["image_only"] is False
    assert result["explanations"]["shap"]

    sid = result["screening_id"]
    assert client.get("/api/screenings").json()[0]["screening_id"] == sid
    assert client.get(f"/api/screenings/{sid}").json()["image"].startswith("data:image/png")
    for language in ("en", "hi", "mr"):
        report = client.post("/api/report", json={"screening_id": sid, "language": language})
        assert report.status_code == 200
        assert report.json()["referral_letter"]


def test_report_leaves_out_placeholder_risk(client):
    sick = {"hba1c": 14, "systolic_bp": 220, "diabetes_duration_years": 30}
    sid = analyze(client, sick)["screening_id"]
    report = client.post("/api/report", json={"screening_id": sid}).json()
    assert "health readings" not in report["patient_summary"]
    assert "risk score" not in report["referral_letter"]


def test_missing_biomarkers_falls_back_to_image_only(client):
    risk = analyze(client, biomarkers=None)["risk"]
    assert risk["image_only"] is True
    assert risk["biomarker_prob"] is None
    assert risk["fused_score"] == risk["image_prob"]


def test_what_if(client):
    sid = analyze(client)["screening_id"]

    def post(modified):
        return client.post("/api/whatif", json={"screening_id": sid, "modified": modified})

    better = post({"hba1c": 6.5, "systolic_bp": 120}).json()
    assert better["delta"] < 0
    assert post({}).json()["delta"] == 0
    assert post({"age": 30}).json()["detail"]["error"] == "locked_factor"
    assert post({"bmi": 22}).json()["detail"]["error"] == "no_baseline"
    assert client.post("/api/whatif", json={"screening_id": "nope", "modified": {}}).status_code == 404


def test_ungradable_image_is_never_scored(client):
    dark = (synthetic_fundus() * 0.1).astype(np.uint8)
    response = client.post("/api/analyze", json={"image": encoded(dark)})
    assert response.status_code == 422
    assert response.json()["detail"]["error"] == "ungradable_image"
    assert client.get("/api/screenings").json() == []


def test_rejects_bad_input(client):
    assert client.post("/api/analyze", json={"image": "%%%"}).status_code == 400
    body = {"image": encoded(synthetic_fundus()), "biomarkers": {"hba1c": 84}}
    assert client.post("/api/analyze", json=body).status_code == 422
    body["biomarkers"] = {"hbA1c": 8.4}  # a misspelt field must not be silently ignored
    assert client.post("/api/analyze", json=body).status_code == 422


def test_without_a_model_analyze_refuses():
    client = client_for(None)
    assert client.get("/api/health").json()["mode"] == "no_model"
    response = client.post("/api/analyze", json={"image": encoded(synthetic_fundus())})
    assert response.status_code == 503


def test_uncertain_prediction_is_deferred():
    class Unsure:
        mode = "model"

        def predict(self, image):
            return Prediction(np.linspace(0.3, 0.8, 25), np.full(5, 0.2), np.zeros((7, 7)), 0.5, 0.7)

    result = analyze(client_for(Unsure()))
    assert result["uncertainty"]["defer"] is True
    assert result["uncertainty"]["reason"] == "low_model_confidence"
    assert result["explanations"]["lesions"] == []
