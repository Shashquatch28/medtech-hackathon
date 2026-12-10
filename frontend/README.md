# DR screening frontend (Next.js)

The web app from `documentation/blueprint.md` §6: all 6 routes, built against the §5 API contract with an in-browser mock, so it runs with **no backend**.
Stack: Next.js 16 (App Router, TypeScript), Tailwind v4 with the RetinaProof design tokens, Radix primitives (shadcn-style), Lucide icons, Framer Motion, react-zoom-pan-pinch, react-compare-slider.

> The blueprint suggests React + Vite + React Router; this uses Next.js App Router instead, as requested. Everything is client-rendered, so it behaves the same way.

## Run

```bash
npm install
npm run dev          # http://localhost:3000  (mock API, placeholder data)
npm run build && npm start
```

Use the live FastAPI service instead of the mock:

```bash
cp .env.example .env.local
# NEXT_PUBLIC_API_BASE=http://localhost:8000
```

The backend needs CORS for the frontend origin (blueprint §7 "Serving"). The header pill shows **Mock API** or **Live API**.

## Routes → features

| Route | Page | Features | Calls |
|---|---|---|---|
| `/` | Dashboard: screening history, KPIs, deferred-cases banner | 4 (queue entry) | local store |
| `/screen` | Upload / camera / sample picker, inline quality gate (blocks *Analyze* and shows recapture tips when `gradable:false`), biomarker form (all 14 §5 fields, all optional) | 1, 3, 5 | `POST /api/quality-check`, `POST /api/analyze` |
| `/result/:id` | Defer banner (largest element, and the grade drops to "provisional"), or a referable / not-referable banner. Grad-CAM overlay with on/off, opacity and split-compare. Grade + 0-4 scale, confidence, fused-risk gauge coloured by band, image-only flag, SHAP ranked ↑↓ in plain language, lesion list | 1, 2, 3, 4, 7 | stored `analyze` response |
| `/result/:id/risk` | What-if sliders for HbA1c, systolic/diastolic BP and BMI only. Age, sex and duration are locked. 300 ms debounce, delta vs baseline, ghost baseline needle | 6 | `POST /api/whatif` |
| `/result/:id/report` | Patient summary + referral letter, language en / hi / mr, copy + print (A4 print CSS) | 8 | `POST /api/report` |
| `/review` | Deferred cases, lowest confidence first. Specialist picks a grade and adds a note, and that grade shows on the result | 4 | local store |

## Where things are

```
src/
├── app/                      routes above (+ screen/biomarker-form.tsx)
├── components/
│   ├── ui/                   button, card, badge, slider, switch, tabs, progress (shadcn-style)
│   ├── result/               DeferBanner, DecisionBanner, GradeCard, ShapList, LesionList
│   ├── heatmap-viewer.tsx    Grad-CAM overlay, zoom/pan, opacity, compare slider
│   ├── risk-gauge.tsx        band-coloured semicircle gauge
│   └── app-shell.tsx         top nav, review count, mock/live pill
├── lib/
│   ├── types.ts              §5 contract types (keep in sync with FastAPI)
│   ├── api/                  index.ts picks mock or http; http.ts = real endpoints
│   ├── store.ts              last analyze responses + history (localStorage)
│   ├── clinical.ts           severity / band / referral labels, plain-language text
│   └── quality.ts            browser quality heuristic used by the mock
└── mocks/                    PLACEHOLDER model, seed screenings, en/hi/mr report templates
public/samples, public/mocks  demo images (public-domain NEI) + generated heatmaps
```

## Mock mode (placeholder data)

Every number in mock mode is a placeholder, not model output.

- **Quality check** really runs the blueprint §7 heuristics in the browser (Laplacian variance, brightness, field-of-view coverage). Thresholds are tuned only on the 4 sample images.
- **Analyze** picks a scenario from the file name: `*uncertain*` → defer, `*clean*` / `*normal*` → grade 0, `*mild*` → grade 1, anything else → referable grade 3. Biomarker probability, fusion and SHAP come from a fake logistic formula in `src/mocks/model.ts`, so the form inputs really change the output.
- **Demo samples on /screen:** Referable DR, Uncertain (defers), Clean retina (grade 0 but moderate risk from biomarkers), Blurry + dark (blocked by the quality gate).
- *Reset demo* on the dashboard restores the seed data.

## Contract notes for the backend

- **Image-only fallback:** the UI treats `risk.biomarker_prob: null` (or missing) as "no biomarkers, image-only" and labels it that way. Please return `null` there rather than a number.
- **`uncertainty.reason` codes the UI knows:** `low_model_confidence`, `high_uncertainty`, `out_of_distribution`, `ungradable_after_retake`. Any other string is shown as-is.
- **`issues` codes:** `blur`, `low_illumination`, `overexposed`, `field_of_view`, each with a recapture tip.
- **Lesion `type` values:** `microaneurysm`, `hemorrhage`, `hard_exudate`, `soft_exudate`, `neovascularization`.
- **`heatmap`:** a base64 PNG, with or without a `data:` prefix. A transparent RGBA heatmap looks best because it is blended with `mix-blend-screen`.
- **No list endpoints yet:** history and the review queue live in the browser (`lib/store.ts`). If you add `GET /api/screenings`, swap it in there.
- Severity → referral interval text and the band thresholds (0.33 / 0.66) in `lib/clinical.ts` are placeholders. Confirm them with a clinician.

Hindi and Marathi texts are drafts. Have a native speaker and a clinician check them. Fundus images are public domain (National Eye Institute, NIH); see `public/images/LICENSES.md`.
