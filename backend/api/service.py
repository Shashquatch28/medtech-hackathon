"""The screening pipeline and the in-memory screening history."""

import base64
import binascii
import threading
import uuid
from collections import OrderedDict
from datetime import datetime, timezone

import cv2

from dr import heatmap
from dr.fusion import Fusion
from dr.predictor import Predictor
from dr.preprocess import decode_image, preprocess
from dr.quality import assess
from dr.tabular import MODIFIABLE, has_biomarkers
from dr.uncertainty import confidence, defer_decision

from . import schemas

MAX_IMAGE_BYTES = 15 * 1024 * 1024
MAX_HISTORY = 200


class ServiceError(Exception):
    def __init__(self, status: int, error: str, message: str, **extra):
        super().__init__(message)
        self.status = status
        self.detail = {"error": error, "message": message, **extra}


def read_image(data: bytes):
    if len(data) > MAX_IMAGE_BYTES:
        raise ServiceError(413, "image_too_large", "Image must be 15 MB or smaller.")
    try:
        return decode_image(data)
    except (ValueError, cv2.error) as exc:
        raise ServiceError(400, "invalid_image", "The file is not a readable image.") from exc


def read_base64(text: str) -> bytes:
    if text.startswith("data:"):
        text = text.partition(",")[2]
    if len(text) > MAX_IMAGE_BYTES * 4 // 3 + 4:
        raise ServiceError(413, "image_too_large", "Image must be 15 MB or smaller.")
    try:
        return base64.b64decode(text, validate=True)
    except (binascii.Error, ValueError) as exc:
        raise ServiceError(400, "invalid_image", "The image is not valid base64.") from exc


def quality_of(rgb) -> schemas.Quality:
    result = assess(rgb)
    return schemas.Quality(
        gradable=result.gradable, quality_score=result.quality_score, issues=result.issues
    )


def _data_url(data: bytes) -> str:
    kind = "png" if data.startswith(b"\x89PNG") else "jpeg"
    return f"data:image/{kind};base64,{base64.b64encode(data).decode('ascii')}"


class Screenings:
    """Kept in memory only: patient data is gone when the server stops."""

    def __init__(self, predictor: Predictor | None, risk_model, fusion: Fusion):
        self.predictor = predictor
        self.risk_model = risk_model
        self.fusion = fusion
        self._records: OrderedDict[str, schemas.ScreeningDetail] = OrderedDict()
        self._lock = threading.Lock()

    def analyze(self, request: schemas.AnalyzeRequest) -> schemas.AnalyzeResponse:
        if self.predictor is None:
            raise ServiceError(
                503,
                "no_model",
                "No trained model is loaded. Train one, or set DR_DEMO_MODE=1 for fake output.",
            )
        data = read_base64(request.image)
        rgb = read_image(data)
        quality = quality_of(rgb)
        if not quality.gradable:
            raise ServiceError(
                422,
                "ungradable_image",
                "Image quality is too low to grade. Please retake the photo.",
                quality=quality.model_dump(),
            )

        pre = preprocess(rgb)
        prediction = self.predictor.predict(pre.image)
        probability = float(prediction.prob_samples.mean())
        referable = probability >= prediction.threshold
        severity = int(prediction.severity_probs.argmax())
        conf = float(confidence(prediction.prob_samples, prediction.threshold))
        defer, reason = defer_decision(conf, referable, severity, prediction.defer_below)

        biomarkers = request.biomarkers or schemas.Biomarkers()
        values = biomarkers.model_dump(exclude_none=True)
        biomarker_prob, factors = None, []
        if has_biomarkers(values):
            biomarker_prob = self.risk_model.predict(values)
            factors = self.risk_model.explain(values)
        fused = self.fusion.fuse(probability, biomarker_prob)

        # Random, not sequential: the browser keeps history across server restarts, and a
        # reused id would show one patient's what-if or report under another's record.
        screening_id = f"scr_{uuid.uuid4().hex[:8]}"
        response = schemas.AnalyzeResponse(
            screening_id=screening_id,
            mode=self.predictor.mode,
            dr_grade=schemas.DrGrade(
                referable=referable,
                severity=severity,
                probability=round(probability, 3),
                threshold=round(prediction.threshold, 3),
            ),
            uncertainty=schemas.Uncertainty(confidence=round(conf, 3), defer=defer, reason=reason),
            heatmap=heatmap.overlay_png(prediction.cam, pre),
            risk=schemas.Risk(
                fused_score=round(fused, 3),
                band=self.fusion.band(fused, referable),
                image_prob=round(probability, 3),
                biomarker_prob=None if biomarker_prob is None else round(biomarker_prob, 3),
                image_only=biomarker_prob is None,
                biomarker_model=None if biomarker_prob is None else self.risk_model.name,
                fusion_fitted=self.fusion.fitted,
            ),
            explanations=schemas.Explanations(
                lesions=heatmap.attention_regions(prediction.cam, pre), shap=factors
            ),
        )
        record = schemas.ScreeningDetail(
            created_at=datetime.now(timezone.utc).isoformat(timespec="seconds"),
            image=_data_url(data),
            biomarkers=biomarkers,
            result=response,
        )
        with self._lock:
            self._records[screening_id] = record
            while len(self._records) > MAX_HISTORY:
                self._records.popitem(last=False)
        return response

    def get(self, screening_id: str) -> schemas.ScreeningDetail:
        with self._lock:
            record = self._records.get(screening_id)
        if record is None:
            raise ServiceError(404, "unknown_screening", f"No screening {screening_id}.")
        return record

    def list(self) -> list[schemas.ScreeningSummary]:
        with self._lock:
            records = list(self._records.values())
        return [
            schemas.ScreeningSummary(
                screening_id=r.result.screening_id,
                created_at=r.created_at,
                mode=r.result.mode,
                referable=r.result.dr_grade.referable,
                severity=r.result.dr_grade.severity,
                fused_score=r.result.risk.fused_score,
                band=r.result.risk.band,
                defer=r.result.uncertainty.defer,
                confidence=r.result.uncertainty.confidence,
            )
            for r in reversed(records)
        ]

    def what_if(self, request: schemas.WhatIfRequest) -> schemas.WhatIfResponse:
        record = self.get(request.screening_id)
        changes = request.modified.model_dump(exclude_none=True)
        locked = sorted(set(changes) - MODIFIABLE)
        if locked:
            raise ServiceError(422, "locked_factor", f"Not modifiable: {', '.join(locked)}")
        baseline = record.biomarkers.model_dump(exclude_none=True)
        if not has_biomarkers(baseline):
            raise ServiceError(
                422, "no_biomarkers", "This screening has no biomarkers to adjust."
            )
        # Only readings that were measured can be adjusted; there is no baseline otherwise.
        unmeasured = sorted(set(changes) - set(baseline))
        if unmeasured:
            raise ServiceError(422, "no_baseline", f"No baseline value: {', '.join(unmeasured)}")

        result = record.result
        biomarker_prob = self.risk_model.predict(baseline | changes)
        fused = self.fusion.fuse(result.risk.image_prob, biomarker_prob)
        return schemas.WhatIfResponse(
            new_fused_score=round(fused, 3),
            delta=round(round(fused, 3) - result.risk.fused_score, 3),
            band=self.fusion.band(fused, result.dr_grade.referable),
        )
