"""FastAPI app. Run from backend/:  uvicorn api.main:app --port 8765 --reload

Environment:
  DR_CHECKPOINT   trained model (default checkpoints/model.pt)
  DR_MODEL_DIR    folder with risk.json and fusion.json (default checkpoints)
  DR_DEMO_MODE    1 = serve clearly labelled fake image results when there is no model
  DR_DEVICE       cpu | xpu | cuda (default: best available)
  DR_MC_PASSES    MC-dropout passes (default 25)
  DR_CORS_ORIGINS comma-separated (default port 3000 on localhost and 127.0.0.1)
  TAVUS_API_KEY, TAVUS_PAL_ID   enable "Talk to Dr Raj" (see api/explainer.py)
"""

import logging
import os
from pathlib import Path

from fastapi import FastAPI, File, Request, UploadFile
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import JSONResponse

from dr.fusion import Fusion
from dr.predictor import DemoPredictor, ModelPredictor
from dr.tabular import load_risk_model

from . import explainer, schemas
from .report import build_report
from .service import MAX_IMAGE_BYTES, Screenings, ServiceError, quality_of, read_image

log = logging.getLogger("dr.api")
BACKEND = Path(__file__).resolve().parents[1]


def service_from_env() -> Screenings:
    checkpoint = Path(os.getenv("DR_CHECKPOINT", BACKEND / "checkpoints" / "model.pt"))
    model_dir = Path(os.getenv("DR_MODEL_DIR", BACKEND / "checkpoints"))
    passes = int(os.getenv("DR_MC_PASSES", "25"))
    predictor = None
    if checkpoint.exists():
        predictor = ModelPredictor(checkpoint, passes, os.getenv("DR_DEVICE"))
    elif os.getenv("DR_DEMO_MODE") == "1":
        log.warning("DEMO MODE: image results are fake")
        predictor = DemoPredictor(passes)
    else:
        log.warning("no checkpoint at %s: /api/analyze will return 503", checkpoint)
    return Screenings(predictor, load_risk_model(model_dir), Fusion.load(model_dir / "fusion.json"))


def create_app(service: Screenings | None = None) -> FastAPI:
    app = FastAPI(title="DR screening service")
    service = service or service_from_env()
    app.add_middleware(
        CORSMiddleware,
        allow_origins=os.getenv("DR_CORS_ORIGINS", "http://localhost:3000,http://127.0.0.1:3000").split(","),
        allow_methods=["GET", "POST"],
        allow_headers=["content-type"],
    )

    @app.exception_handler(ServiceError)
    def service_error(_: Request, exc: ServiceError) -> JSONResponse:
        return JSONResponse(status_code=exc.status, content={"detail": exc.detail})

    @app.get("/api/health")
    def health() -> dict:
        return {
            "status": "ok",
            "mode": service.predictor.mode if service.predictor else "no_model",
            "biomarker_model": service.risk_model.name,
            "explainer": explainer.configured(),
        }

    # Plain `def` endpoints run in a thread pool, so inference does not block the loop.
    @app.post("/api/quality-check", response_model=schemas.Quality)
    def quality_check(image: UploadFile = File(...)):
        return quality_of(read_image(image.file.read(MAX_IMAGE_BYTES + 1)))

    @app.post("/api/analyze", response_model=schemas.AnalyzeResponse)
    def analyze(request: schemas.AnalyzeRequest):
        return service.analyze(request)

    @app.post("/api/whatif", response_model=schemas.WhatIfResponse)
    def what_if(request: schemas.WhatIfRequest):
        return service.what_if(request)

    @app.post("/api/report", response_model=schemas.ReportResponse)
    def report(request: schemas.ReportRequest):
        summary, letter = build_report(service.get(request.screening_id), request.language)
        return schemas.ReportResponse(patient_summary=summary, referral_letter=letter)

    @app.get("/api/screenings", response_model=list[schemas.ScreeningSummary])
    def screenings():
        return service.list()

    @app.get("/api/screenings/{screening_id}", response_model=schemas.ScreeningDetail)
    def screening(screening_id: str):
        return service.get(screening_id)

    # "Talk to Dr Raj" (Tavus AI explainer). The Tavus key stays in this service.
    @app.get("/api/explainer/status")
    def explainer_status() -> dict:
        return {"configured": explainer.configured()}

    call_limit = explainer.DailyLimit()

    @app.post("/api/explainer/conversations", response_model=explainer.Conversation)
    def explainer_start(request: explainer.ConversationRequest):
        return explainer.start_conversation(request, call_limit)

    @app.post("/api/explainer/conversations/{conversation_id}/end")
    def explainer_end(conversation_id: str) -> dict:
        explainer.end_conversation(conversation_id)
        return {"ended": True}

    return app


app = create_app()
