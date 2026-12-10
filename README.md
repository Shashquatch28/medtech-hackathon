# MedTech Hackathon: diabetic retinopathy screening

Fundus photo plus biomarkers in; referral decision, risk score, explanation and a
"send to a specialist" flag out. Spec: [documentation/blueprint.md](documentation/blueprint.md).

A screening aid, not a diagnostic device.

## Setup

Python 3.12 and Node 22. The web app is in `frontend/` (Next.js, see its [README](frontend/README.md))
and the ML code and API are in `backend/`.

```powershell
cd backend
uv venv .venv --python 3.12
uv pip install --python .venv\Scripts\python.exe torch torchvision --index-url https://download.pytorch.org/whl/xpu
uv pip install --python .venv\Scripts\python.exe -r requirements.txt
```

The `xpu` index is for Intel Arc. See `requirements.txt` for NVIDIA and CPU.

```powershell
cd frontend
npm install
```

## Run

UI only, on its built-in sample data:

```powershell
cd frontend
npm run dev
```

Full stack. Without a trained model, `DR_DEMO_MODE=1` makes the API return fake image
results that are labelled "demo" on every result and report:

```powershell
cd backend
$env:DR_DEMO_MODE = "1"
.venv\Scripts\python.exe -m uvicorn api.main:app --port 8765
```

```powershell
cd frontend
$env:NEXT_PUBLIC_API_BASE = "http://localhost:8765"
npm run dev
```

Then open http://localhost:3000. To avoid setting the variable each time, put
`NEXT_PUBLIC_API_BASE=http://localhost:8765` in `frontend/.env.local`.

The API accepts browser requests from port 3000 on this computer. To open the app from a
phone or another host, add that address to `DR_CORS_ORIGINS`.

## Train

Unzip APTOS 2019 so that `data/aptos2019/` holds `train.csv` and `train_images/`.
From `backend/`:

```powershell
.venv\Scripts\python.exe scripts\calibrate_quality.py ..\data\aptos2019\train_images
.venv\Scripts\python.exe scripts\train.py --data-dir ..\data\aptos2019
.venv\Scripts\python.exe scripts\evaluate.py --csv ..\data\messidor2\messidor_data.csv --images-dir ..\data\messidor2\images
```

1. `calibrate_quality.py` shows how many real photos the quality gate rejects. Tune
   `Thresholds` in `dr/quality.py` until that is sensible.
2. `train.py` downloads ImageNet weights on first run, trains, calibrates, and writes
   `checkpoints/model.pt` and `checkpoints/test_report.json`. The API loads the
   checkpoint at startup.
3. `evaluate.py` is the external test on Messidor-2.

Preprocessed images are cached in `data/aptos2019/cache_224/`. Delete that folder if you
change `dr/preprocess.py`.

Biomarker model, from the public [NHANES](https://wwwn.cdc.gov/nchs/nhanes/) 2005-2008
survey. `prepare_nhanes.py` lists the files to download into `data/nhanes/`.

```powershell
.venv\Scripts\python.exe scripts\prepare_nhanes.py --data-dir ..\data\nhanes --out ..\data\risk.csv
.venv\Scripts\python.exe scripts\train_risk.py --csv ..\data\risk.csv --label retinopathy
```

This writes `checkpoints/risk.json`. To keep models elsewhere, pass `--out-dir` and point
`DR_MODEL_DIR` at the same folder.

What it is and is not:

- 1,105 people with diabetes, 355 with retinopathy graded from retinal photos.
  Five-fold cross-validated AUROC 0.79. Not tested on another population.
- It predicts **any** retinopathy. The image model predicts **referable** retinopathy
  (moderate or worse), so the two numbers are not the same thing.
- US adults aged 40 and over. It may not carry over to Indian patients or younger ones.
- Predicted risk is constrained never to fall as a modifiable reading rises. This is a
  prior we impose, so what-if shows an association, not the proven effect of a treatment.
- NCHS permits this data for statistical analysis and reporting only, with no attempt to
  identify participants.

## Test

```powershell
cd backend
.venv\Scripts\python.exe -m pytest
```

```powershell
cd frontend
npm run build
```

## Not real yet

| Piece | State | What it needs |
| --- | --- | --- |
| Image grading, defer thresholds | no trained model | APTOS, then `train.py` |
| Biomarker risk, SHAP, what-if | trained on US survey data; placeholder until `risk.json` is present | validation on local patients |
| Fusion weights | preset 0.7 image / 0.3 biomarkers | patients with both a photo and readings |
| Quality-gate thresholds | set on drawn images | `calibrate_quality.py` on real photos |
| "Lesion" callouts | attention peaks, lesion type not named | lesion labels (IDRiD) |
| Hindi and Marathi report text | unreviewed | a native-speaking clinician |

## Additions to the blueprint contract

- `GET /api/health`, `GET /api/screenings`, `GET /api/screenings/{id}`. The web app does not use
  these yet: it keeps its own history in the browser.
- `screening_id` is random (`scr_1a2b3c4d`), so an id is never reused after a restart.
- Response fields: `mode`, `dr_grade.threshold`, `risk.image_only`, `risk.biomarker_model`,
  `risk.fusion_fitted`; each lesion carries `x`, `y` as fractions of the photo.
- `/api/analyze` answers 422 for an ungradable photo and 503 when no model is loaded.
- Screening history is held in memory only and is lost on restart.
