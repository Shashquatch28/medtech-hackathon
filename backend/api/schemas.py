"""Interface contract (blueprint section 5). The frontend mirrors these in src/types.ts."""

from typing import Literal

from pydantic import BaseModel, ConfigDict, Field

Band = Literal["low", "moderate", "high"]
Mode = Literal["model", "demo"]


class Biomarkers(BaseModel):
    """Every field optional. Ranges only reject obvious typos and unit mix-ups."""

    model_config = ConfigDict(extra="forbid")

    age: float | None = Field(None, ge=0, le=120)
    sex: Literal["M", "F"] | None = None
    diabetes_duration_years: float | None = Field(None, ge=0, le=90)
    hba1c: float | None = Field(None, ge=3, le=20)
    fasting_glucose: float | None = Field(None, ge=30, le=700)
    systolic_bp: float | None = Field(None, ge=60, le=260)
    diastolic_bp: float | None = Field(None, ge=30, le=160)
    total_cholesterol: float | None = Field(None, ge=50, le=600)
    triglycerides: float | None = Field(None, ge=20, le=2000)
    creatinine: float | None = Field(None, ge=0.1, le=20)
    egfr: float | None = Field(None, ge=1, le=200)
    bmi: float | None = Field(None, ge=10, le=80)
    smoker: bool | None = None
    on_insulin: bool | None = None


class Quality(BaseModel):
    gradable: bool
    quality_score: float
    issues: list[str]


class AnalyzeRequest(BaseModel):
    image: str = Field(description="base64, with or without a data: URL prefix")
    biomarkers: Biomarkers | None = None


class DrGrade(BaseModel):
    referable: bool
    severity: int
    probability: float
    threshold: float


class Uncertainty(BaseModel):
    confidence: float
    defer: bool
    reason: str


class Risk(BaseModel):
    fused_score: float
    band: Band
    image_prob: float
    biomarker_prob: float | None
    image_only: bool
    biomarker_model: Literal["placeholder", "trained"] | None
    fusion_fitted: bool


class Lesion(BaseModel):
    type: str
    confidence: float
    x: float
    y: float


class Factor(BaseModel):
    factor: str
    contribution: float
    direction: Literal["increases", "decreases"]


class Explanations(BaseModel):
    lesions: list[Lesion]
    shap: list[Factor]


class AnalyzeResponse(BaseModel):
    screening_id: str
    mode: Mode
    dr_grade: DrGrade
    uncertainty: Uncertainty
    heatmap: str
    risk: Risk
    explanations: Explanations


class WhatIfRequest(BaseModel):
    screening_id: str
    modified: Biomarkers


class WhatIfResponse(BaseModel):
    new_fused_score: float
    delta: float
    band: Band


class ReportRequest(BaseModel):
    screening_id: str
    language: Literal["en", "hi", "mr"] = "en"


class ReportResponse(BaseModel):
    patient_summary: str
    referral_letter: str


class ScreeningSummary(BaseModel):
    screening_id: str
    created_at: str
    mode: Mode
    referable: bool
    severity: int
    fused_score: float
    band: Band
    defer: bool
    confidence: float


class ScreeningDetail(BaseModel):
    created_at: str
    image: str = Field(description="data: URL of the submitted photo")
    biomarkers: Biomarkers
    result: AnalyzeResponse
