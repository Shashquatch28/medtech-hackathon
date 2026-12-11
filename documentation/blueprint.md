# Diabetic Retinopathy Screening — Technical Blueprint

_Master build spec. Companion to `DR-Features.md` (quick feature list). This doc carries the technical requirements, the frontend/AI module specs, and the API contract._

---

## 1. Overview & value proposition

A point-of-care diabetic retinopathy (DR) screening system: a fundus image + the patient's systemic biomarkers go in; a referral decision, a fused risk score, an interpretable explanation, and a confidence-gated "defer to human" flag come out.

**What makes it more than a classifier (pitch pillars):**
- **Novelty** — systemic biomarker fusion for risk stratification + an uncertainty-aware defer protocol, not just image grading.
- **Impact** — catches referable DR (and pre-visible risk) earlier, with a safety net that refuses to guess on bad data.
- **POC** — end-to-end capture → result loop, demoed live.

---

## 2. Locked technical decisions

| # | Decision | Choice |
| --- | --- | --- |
| 1 | Primary task / threshold | Binary **referable DR** = ICDR grade ≥2 (moderate-or-worse) vs none/mild. 5-class severity as secondary head. |
| 2 | Backbone + preprocessing | **EfficientNet-B0**, ImageNet transfer, **Ben Graham** preprocessing. |
| 3 | Datasets | Train/dev **APTOS 2019**; external test **Messidor-2**; IDRiD optional (lesion labels). |
| 4 | Fusion | **Late fusion** — image prob + tabular (XGBoost/logistic) prob → logistic-regression stacker. |
| 5 | Inference location | Laptop/local server for demo; device sends image, gets result. "Edge" = design property of the small model. |

**Open data item:** no public dataset pairs fundus images with full biomarker panels for the *same* patient at the size we need (BRSET/mBRSET are credentialed-access). → tabular risk model is trained **separately** on a clinical/DR-risk dataset; fusion is at decision level. If the hospital provides real paired records, upgrade later.

---

## 3. Features — technical requirements

Build set = 1–7. Each: inputs → method → output, plus acceptance criteria.

**1. DR detection + severity grade** `[CORE]`
- In: preprocessed fundus image (224×224×3).
- Method: EfficientNet-B0 → 2 heads: binary referable (sigmoid) + 5-class severity (softmax).
- Out: `referable: bool`, `severity: int 0–4`, `probability: float`.
- Accept: referable **sensitivity ≥ 0.90** on held-out APTOS; report specificity + AUROC.

**2. Lesion-localizing interpretability** `[CORE]`
- In: trained model + image.
- Method: Grad-CAM++ on final conv block; overlay on original.
- Out: heatmap image (base64 PNG) + optional lesion callouts (peaks).
- Accept: heatmap highlights clinically plausible regions on ≥ a few validated examples.

**3. Systemic biomarker fusion** `[DIFF]`
- In: biomarker vector (see §5 schema) + image referable prob.
- Method: XGBoost/logistic on tabular → prob; logistic-regression stacker fuses the two.
- Out: `fused_score: float`, `band: low|moderate|high`, component probs.
- Accept: fused model AUROC ≥ image-only AUROC on the eval split; graceful degradation if biomarkers missing (fall back to image-only, flagged).

**4. Defer / abstention protocol** `[DIFF]`
- In: model + image.
- Method: MC-dropout (N=20–30 forward passes) → predictive entropy/variance; temperature scaling for calibration; threshold → defer.
- Out: `confidence: float`, `defer: bool`, `reason: str`.
- Accept: reliability diagram + accuracy-rejection curve; accuracy on retained set rises as coverage drops.

**5. Image-quality gating** `[BUILD]`
- In: raw captured image (pre-grading).
- Method: heuristics (Laplacian-variance blur, brightness histogram, circular field-of-view mask coverage) and/or small CNN trained on EyeQ quality labels.
- Out: `gradable: bool`, `quality_score: float`, `issues: [str]`.
- Accept: ungradable images are blocked from scoring and routed to recapture/defer.

**6. Modifiable-risk "what-if"** `[BUILD]`
- In: current biomarkers + user-adjusted values.
- Method: re-run tabular model with modified HbA1c/BP/weight.
- Out: `new_fused_score`, `delta` vs baseline.
- Accept: interactive; only modifiable factors are adjustable (age/sex/duration locked).

**7. Explainable risk reasoning** `[BUILD]`
- In: fused model + inputs.
- Method: SHAP on the tabular model (per-factor contribution) + named lesion callouts from §feature 2.
- Out: ranked `shap: [{factor, contribution, direction}]` + lesion list, rendered as plain-language reasons.
- Accept: top contributing factors shown for every result.

**Reach:** 8 Multilingual report · 9 Offline/edge. **Backlog:** 10 care-gap · 11 DME · 12 fairness.

---

## 4. System architecture

```
[Capture device / upload]
        │  image
        ▼
[Frontend web app] ──(biomarker form)──┐
        │  POST /quality-check         │
        ▼                              │
[AI service: FastAPI]                  │
   ├─ quality gate (5)                 │
   ├─ preprocess (Ben Graham)          │
   ├─ EfficientNet-B0 → grade (1)      │
   ├─ MC-dropout + temp scaling → defer(4)
   ├─ Grad-CAM++ → heatmap (2)         │
   ├─ tabular model ◄──────────────────┘ biomarkers (3)
   ├─ late-fusion stacker → risk (3)
   ├─ SHAP + lesion callouts (7)
   └─ what-if recompute (6)
        │  JSON + base64 heatmap
        ▼
[Frontend renders result]
```

Frontend and AI service are decoupled by the §5 contract. Frontend builds against mock JSON; backend must only match the schema.

---

## 5. Interface contract (freeze this first)

All JSON. Image sent as multipart or base64. **Frontend mocks these responses to work without the backend.**

**`POST /api/quality-check`** — feature 5
```json
// req: multipart image
// res:
{ "gradable": true, "quality_score": 0.87, "issues": [] }
// ungradable example:
{ "gradable": false, "quality_score": 0.31, "issues": ["blur", "low_illumination"] }
```

**Biomarker object** (reused below)
```json
{
  "age": 58, "sex": "M",
  "diabetes_duration_years": 12,
  "hba1c": 8.4, "fasting_glucose": 160,
  "systolic_bp": 145, "diastolic_bp": 90,
  "total_cholesterol": 210, "triglycerides": 180,
  "creatinine": 1.1, "egfr": 72, "bmi": 28.5,
  "smoker": false, "on_insulin": true
}
```
All biomarker fields optional; missing → image-only fallback.

**`POST /api/analyze`** — features 1,2,3,4,7
```json
// req: { "image": "<base64>", "biomarkers": { ...biomarker object... } }
// res:
{
  "screening_id": "scr_001",
  "dr_grade": { "referable": true, "severity": 3, "probability": 0.91 },
  "uncertainty": { "confidence": 0.88, "defer": false, "reason": "" },
  "heatmap": "<base64 png>",
  "risk": {
    "fused_score": 0.74, "band": "high",
    "image_prob": 0.91, "biomarker_prob": 0.63
  },
  "explanations": {
    "lesions": [ { "type": "hemorrhage", "confidence": 0.8 } ],
    "shap": [
      { "factor": "hba1c", "contribution": 0.22, "direction": "increases" },
      { "factor": "diabetes_duration_years", "contribution": 0.15, "direction": "increases" }
    ]
  }
}
// defer example: "uncertainty": { "confidence": 0.41, "defer": true, "reason": "low_model_confidence" }
```

**`POST /api/whatif`** — feature 6
```json
// req: { "screening_id": "scr_001", "modified": { "hba1c": 6.5, "systolic_bp": 120 } }
// res: { "new_fused_score": 0.48, "delta": -0.26, "band": "moderate" }
```

**`POST /api/report`** — feature 8 (reach)
```json
// req: { "screening_id": "scr_001", "language": "hi" }
// res: { "patient_summary": "...", "referral_letter": "..." }
```

---

## 6. Frontend module — multi-page web app

**Goal:** frontend dev starts now, against mock JSON, zero backend dependency.
**Suggested stack:** React + Vite + Tailwind; mock layer via MSW or static JSON files matching §5. Client-side routing (React Router). State: keep the last `analyze` response in context so Result sub-pages reuse it.

**Pages / routes & which feature lives where:**

| Route | Page | Features hosted | Consumes |
| --- | --- | --- | --- |
| `/` | **Dashboard / History** — list of screenings, entry point, deferred-cases count | (4 queue entry) | mock list |
| `/screen` | **New Screening** — image upload/capture + biomarker intake form; runs quality check inline | 1, 3, 5 (entry) | `/quality-check`, `/analyze` |
| `/result/:id` | **Result** — grade badge, severity, Grad-CAM heatmap overlay, confidence/defer banner, fused risk gauge, SHAP reasons + lesion list | 1, 2, 3, 4, 7 | `/analyze` |
| `/result/:id/risk` | **Risk & What-if** — sliders for HbA1c/BP/weight → live risk recompute | 6 | `/whatif` |
| `/result/:id/report` | **Report & Referral** — patient summary + referral letter, language switch | 8 (reach) | `/report` |
| `/review` | **Review Queue** — deferred low-confidence cases for a human | 4 | mock list |

**Per-page component requirements:**
- **New Screening:** file/camera input; on upload → call quality-check → if `gradable:false`, show `issues` and block submit with a recapture prompt; biomarker form (all fields from §5, all optional); submit → `/analyze` → route to Result.
- **Result:** heatmap rendered as image overlay on the original with an opacity toggle; defer state = prominent amber banner ("Low confidence — route to specialist") that visually overrides the grade; risk gauge colored by band (low/moderate/high); SHAP shown as a ranked bar/`↑↓` list in plain language.
- **Risk & What-if:** sliders only for modifiable factors (HbA1c, BP, weight/BMI); age/sex/duration read-only; debounce → `/whatif`; show delta vs baseline.
- **Report:** language dropdown (en/hi/mr); copy/print buttons.

**Design:** clinical, high-contrast, legible; the defer/safety state must be the most visually dominant element on the Result page.

---

## 7. AI module — full spec

**Datasets**
- **APTOS 2019** (Kaggle) — 3,662 images, grades 0–4 → train/dev (binary label = grade≥2).
- **Messidor-2** — external generalization test.
- **IDRiD** (optional) — lesion segmentation for sharper heatmap/callouts.
- **EyeQ** (optional) — fundus image-quality labels for feature 5.
- **Tabular/biomarker** — separate clinical/DR-risk dataset (public) for the risk model; hospital-collected paired records if available.

**Preprocessing (Ben Graham)**
- Circular crop to retina; resize to 224×224 (B0 native); subtract Gaussian-blurred local average color; clip; normalize to ImageNet stats. (Alt: CLAHE on green channel.)

**Model**
- EfficientNet-B0, ImageNet weights; replace classifier with 2 heads (binary + 5-class); dropout layer retained for MC-dropout.

**Training**
- Imbalance: weighted loss / oversampling / focal loss (most images are grade 0).
- Augmentation: H/V flip, rotation, mild brightness/contrast; avoid aggressive color shifts (fundus color is signal).
- Optimizer AdamW, LR ~1e-4, cosine or step decay, mixed precision, early stopping on val sensitivity/QWK.

**Metrics**
- Primary: **sensitivity** (screening). Also: specificity, AUROC, PR-AUC.
- 5-class: quadratic weighted kappa (QWK).
- Calibration: ECE + reliability diagram.
- Abstention: coverage-vs-accuracy / accuracy-rejection curve.
- Generalization: all of the above on Messidor-2.

**Uncertainty / defer (feature 4)**
- MC-dropout, N=20–30 stochastic passes → mean prob + predictive entropy/variance.
- Temperature scaling on a calibration split.
- Defer threshold on confidence/entropy (tune on the accuracy-rejection curve).

**Quality gating (feature 5)**
- Heuristics first (Laplacian variance, brightness histogram, FOV mask coverage); upgrade to a small CNN on EyeQ if time.

**Fusion (feature 3)**
- Tabular model: XGBoost or logistic regression → DR-risk prob.
- Late fusion: logistic-regression stacker over [image_prob, biomarker_prob] → fused_score → band thresholds.
- Missing biomarkers → image-only path, flagged in response.

**Explainability (feature 7)**
- Grad-CAM++ for image; SHAP (TreeSHAP for XGBoost) for tabular factors; render plain-language.

**Serving**
- FastAPI implementing §5 endpoints; load model once at startup; return heatmap as base64 PNG; CORS enabled for the frontend dev server.

---

## 8. Build order & parallelization

- **Frontend (now, unblocked):** scaffold app + all 6 pages against mock JSON from §5.
- **AI track A:** data pipeline → preprocessing → EfficientNet-B0 → binary grade (feature 1) → save model. **First priority; unblocks everything.**
- **AI track B (after model):** Grad-CAM (2), MC-dropout + calibration (4), quality gate (5).
- **AI track C:** tabular model + fusion (3), SHAP (7), what-if (6).
- **Integration:** stand up FastAPI, swap frontend mocks for live calls, run capture→result loop end-to-end.
- **Cut order if behind:** 6 → 7 → reach features; never cut the integration or feature 1.

---

## 9. Optional module — Chromatic pupillometry (implement last)

_Status: **OPTIONAL, additive, built last.** The whole system must run and demo fully with this disabled. Toggle: `PUPILLOMETRY_ENABLED` (default off). This is the Option-B hybrid: keep the fundus + biomarker core as the validated POC; add pupillometry as a novel sensor channel if — and only if — time and hardware allow._

### 9.1 Principle — graceful degradation
Pupillometry has **zero coupling** to the core. Grade, biomarker risk, and defer are produced with no dependency on it: no shared code path, no blocking call, no required input. If the hardware or data never lands, flip the flag and ship the core product from §1–§8 unchanged.

### 9.2 What it adds
A chromatic-pupillometry capture (IR camera + colored-light stimuli + pupil tracking) yields a **neural dysfunction signal** that can appear *before* visible lesions — complementing the structural (image) and systemic (biomarker) channels, and strengthening the "early recognition before vision loss" thesis. **Retinal oximetry is explicitly out of scope** (DIY validity, pupil dilation = medical act, photobiological safety — all out of hackathon scope).

### 9.3 Honest contribution — adjunct flag, NOT a trained input
No public pupillometry-DR dataset exists, so pupillometry is **not** a trained input to the fusion stacker (its weight can't be learned). Instead:
- Core prediction = trained image + biomarker fusion (unchanged).
- Pupillometry → a **rule-based neural dysfunction flag** (normal / borderline / abnormal) from reference ranges on PIPR, constriction latency, amplitude, velocity.
- It feeds the defer/escalation logic only, and can **escalate but never downgrade**: if the trained model says low/moderate but the neural flag is abnormal → escalate to "sub-clinical neural signal — recommend monitoring / earlier recall." Documented rule, not a model.

### 9.4 The five seams (build as empty pass-throughs from day one)
1. **Contract** — optional nullable `pupillometry` block in `/analyze` request + response; core ignores it when null.
2. **Endpoint** — separate `/pupillometry` service; orchestrator calls it optionally with a short timeout; absence / failure / timeout → proceed with image + biomarker.
3. **Fusion** — combiner takes `channels = {image, biomarker, pupillometry?}`; operates only on keys present.
4. **UI** — `<PupillometryPanel data={result.pupillometry} />` renders null when absent; the Result page must be visually complete without it.
5. **Report** — pupillometry section appended only when present.

### 9.5 Optional pupillometry block (contract addition to §5)
```json
"pupillometry": {
  "trials": [
    { "color": "blue", "wavelength_nm": 470,
      "constriction_amplitude_pct": 38.2,
      "latency_ms": 240, "constriction_velocity_mm_s": 4.1,
      "pipr_6s_pct": 12.5 }
  ],
  "neural_flag": "abnormal",          // normal | borderline | abnormal (rule-based)
  "quality": { "blinks": 2, "fixation_loss": 0.04, "gradable": true }
}
// when disabled / absent:  "pupillometry": null
```

### 9.6 Build & cut rules
- Build the core end-to-end and demo-ready **first**; do not touch pupillometry until then.
- Pupillometry runs as a **parallel track behind the flag** (hardware captures signal; software writes the heuristic flag + panel).
- Integration = filling the five seams at one merge point.
- It is the **first feature cut**; cutting = flipping the flag, not a rewrite.
- **Demo resilience:** if the rig misbehaves live, flip the flag mid-demo and narrate it as graceful degradation — the core screening never depends on the experimental channel.

> Feature ref: **#15 Chromatic pupillometry channel [OPTIONAL]** — neural early-warning sensor, additive, built last, core runs without it.
