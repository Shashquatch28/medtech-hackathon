# MedTech Hackathon: diabetic retinopathy screening

Fundus photo plus biomarkers in; referral decision, risk score, explanation and a
"send to a specialist" flag out. Spec: [documentation/blueprint.md](documentation/blueprint.md).

A screening aid, not a diagnostic device.

## Setup

Python 3.12 and Node 22.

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

UI only, on sample data:

```powershell
cd frontend
npm run dev:mock
```

Full stack. Without a trained model, `DR_DEMO_MODE=1` makes the API return fake image
results that are labelled "demo" everywhere:

```powershell
cd backend
$env:DR_DEMO_MODE = "1"
.venv\Scripts\python.exe -m uvicorn api.main:app --port 8765
```

```powershell
cd frontend
npm run dev
```

Then open http://localhost:5173.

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

Biomarker model, once a tabular dataset is chosen:

```powershell
.venv\Scripts\python.exe scripts\train_risk.py --csv ..\data\risk.csv --label retinopathy
```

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
| Biomarker risk, SHAP, what-if | hand-set placeholder weights | a tabular dataset, then `train_risk.py` |
| Fusion weights | preset 0.7 image / 0.3 biomarkers | patients with both a photo and readings |
| Quality-gate thresholds | set on drawn images | `calibrate_quality.py` on real photos |
| "Lesion" callouts | attention peaks, lesion type not named | lesion labels (IDRiD) |
| Hindi and Marathi report text | unreviewed | a native-speaking clinician |

## Additions to the blueprint contract

- `GET /api/health`, `GET /api/screenings`, `GET /api/screenings/{id}` for the history and review pages.
- Response fields: `mode`, `dr_grade.threshold`, `risk.image_only`, `risk.biomarker_model`,
  `risk.fusion_fitted`; each lesion carries `x`, `y` as fractions of the photo.
- `/api/analyze` answers 422 for an ungradable photo and 503 when no model is loaded.
- Screening history is held in memory only and is lost on restart.
