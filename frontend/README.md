# RetinaProof web app

The web app from [`documentation/blueprint.md`](../documentation/blueprint.md) §6: all six routes, built against the §5 API contract with an in-browser mock, so it runs with **no backend**. A product landing page lives at `/about`.

Stack: Next.js 16 (App Router, TypeScript, React Compiler), Tailwind v4 with the RetinaProof design tokens, Radix primitives (shadcn-style), Lucide icons, react-zoom-pan-pinch, react-compare-slider (lazy-loaded).

![Deferred result: the amber defer banner is the most dominant element](docs/screenshots/05-result-deferred.png)

## Run

```bash
npm install
npm run dev          # http://localhost:3000  (mock API, placeholder data)
npm run build && npm start
npm run lint         # ESLint (next/core-web-vitals + typescript)
npm run typecheck    # tsc --noEmit
```

QA kit (needs the app running; uses your installed Chrome, writes screenshots to `qa-output/`):

```bash
npm run qa:sweep          # every route at 360 / 768 / 1024 / 1440 px: overflow, clipping, <24px targets, console errors
npm run qa:interactions   # input latency (Event Timing, like INP) for real actions at 4x CPU slowdown
npm run qa:e2e            # capture → analyse → result → dashboard → ⌘K → review, end to end
# BASE_URL=http://localhost:3000 by default; CHROME_PATH=/path/to/chrome to override the browser
```

Use the live FastAPI service instead of the mock:

```bash
cp .env.example .env.local
# NEXT_PUBLIC_API_BASE=http://localhost:8765
```

The backend needs CORS for the frontend origin (blueprint §7 "Serving"). The header pill shows **Mock API · placeholder data** or **Live API**.

## Routes → features

| Route | Page | Features | Calls |
|---|---|---|---|
| `/` | Dashboard: deferred-cases alert, KPIs, case-mix strip (grade + risk band), searchable and filterable screening list with thumbnails | 4 (queue entry) | local store |
| `/screen` | Capture (ESP32 IR camera file, phone camera or upload, demo samples), inline quality gate that blocks *Analyze* with recapture tips, biomarker form (all 14 §5 fields, optional) | 1, 3, 5 | `POST /api/quality-check`, `POST /api/analyze` |
| `/result/:id` | Defer banner (largest element; the grade drops to "provisional") or referable / not-referable banner. Grad-CAM viewer with on/off, opacity, zoom, split-compare and numbered attention peaks (found in the browser from the heatmap; shown only when lesions were called out, labelled as peaks, not lesion positions). Grade + 0–4 scale, confidence, fused-risk gauge by band, image-only flag, SHAP ranked ↑↓ in plain language, lesion list | 1, 2, 3, 4, 7 | stored `analyze` response |
| `/result/:id/risk` | What-if sliders for HbA1c, systolic/diastolic BP and BMI only. Age, sex and duration are locked. 300 ms debounce, delta vs baseline, ghost baseline needle | 6 | `POST /api/whatif` |
| `/result/:id/report` | Patient summary (with a large-print switch for low-vision patients) + referral letter in en / hi / mr, copy, print or save as PDF (A4 print layout with letterhead) | 8 | `POST /api/report` |
| `/review` | Deferred cases, lowest confidence first. The specialist picks a grade (keys `0`–`4`, `j`/`k` to move, `⌘↵` to save) and adds a note; that grade replaces the AI's everywhere | 4 | local store |
| `/about` | Product landing page (not part of the blueprint routes) | – | – |

Press <kbd>⌘K</kbd> (or <kbd>/</kbd>) anywhere in the app to search screenings, jump between pages or load a demo sample; <kbd>g</kbd> then <kbd>d</kbd> / <kbd>n</kbd> / <kbd>r</kbd> jumps to Dashboard / New screening / Review.

## Design system: "clinical calm"

All tokens live in the `@theme` block of [`src/app/globals.css`](src/app/globals.css) and become Tailwind utilities.

- **Colour.** Ink navy text, ophthalmic teal (`teal-700`) as the only interactive colour, cool paper background. Retina orange is used only in the logo. **Red / amber / green are reserved for clinical state** (referable, defer, not referable) and risk bands; nothing decorative uses them. White text on solid amber uses `--color-defer` (amber-700) to pass WCAG AA.
- **Surfaces.** Light everywhere; the **only dark surface is the retina image viewer**. Radius 10–14 px (`rounded-lg` controls, `rounded-card` cards), 1 px borders, very soft shadows.
- **Type.** Inter for UI, IBM Plex Mono for IDs, Noto Sans Devanagari for hi/mr. One scale: `text-title` (page), `text-section` (card), `text-label`, `text-body`, `text-caption`, `text-overline`, `text-metric`. Tabular numerals are on globally.
- **Icons.** Lucide only, one stroke width (`--icon-stroke`, also set through `LucideProvider`).
- **Motion.** 150–250 ms ease-out, `prefers-reduced-motion` respected. The single motion effect in clinical screens is the scan sweep over the retina while an image is checked or analysed. The landing page uses exactly one effect: a Grad-CAM "lens" over the retina.
- **States.** One teal focus ring (`:focus-visible`) for every control; hover, active and disabled states on all buttons, rows and toggles. Skeletons (never a lone spinner) while data hydrates or generates; empty states with an icon and a next action.
- **Buttons.** One `primary` per view, `secondary` (outline) for supporting actions, `ghost` for tertiary; `danger` and `defer` only for clinical-state actions.
- **Accessibility.** Colour is never the only signal: grade badges carry shield icons (referable / not), risk badges carry signal-strength icons, statuses carry their own icons and words. Landmarks, skip link, `aria-current`, labelled controls, keyboard-operable segmented controls and grade pickers.

If you add a custom token scale (font size, radius, shadow), also register it in `src/lib/utils.ts` so `cn()` (tailwind-merge) does not drop it.

## Performance: keeping it fast on clinic phones

Measured with Lighthouse (mobile profile: slow 4G, 4x CPU) on a production build: performance 85–90 on every app route, accessibility 100, layout shift 0, and every measured interaction under 200 ms at 4x CPU. Rules that got it there; keep them:

- **Fonts.** Only Inter is preloaded. IBM Plex Mono and Noto Sans Devanagari load on first use; Devanagari applies only to elements marked `lang="hi"` / `lang="mr"` (it is deliberately not in the default font stack). Always tag Hindi/Marathi text with `lang`.
- **Images.** Static fundus images go through `FundusImage` / `FundusThumb` (`next/image`: resized, WebP/AVIF). Device captures are data URLs and render as-is.
- **JavaScript.** No animation library: motion is CSS. The ⌘K palette loads in idle time, and the compare slider loads on first use. React Compiler memoises components, so typing or dragging only re-renders what changed.
- **Rendering.** No `backdrop-filter` on sticky/fixed bars (it repaints on every scroll frame on low-end phones). Skeletons pulse opacity (compositor-only), not a shimmering background. The landing lens moves via CSS variables, not React state.
- **Layout shift.** Anything that appears after client data loads keeps a reserved slot (e.g. the dashboard's defer alert / all-clear strip).

## Where things are

```
src/
├── app/
│   ├── (app)/                 the clinical app: dashboard, screen, result/[id]/{risk,report}, review
│   │   ├── layout.tsx         app shell
│   │   ├── loading.tsx        route skeleton
│   │   └── screen/_components biomarker form
│   ├── (marketing)/about      landing page
│   ├── globals.css            design tokens + utilities + print styles
│   └── icon.png, apple-icon.png, favicon.ico
├── components/
│   ├── ui/                    primitives: button, card, badge, input, segmented, slider, switch,
│   │                          dialog, tooltip, toast, kbd, accordion, feedback (skeleton, empty state)
│   ├── shell/                 sidebar + topbar + mobile tabs, ⌘K command menu, page header, API pill
│   ├── clinical/              severity/band/outcome badges, risk gauge, heatmap viewer, scan sweep
│   ├── result/                defer + decision banners, grade card, SHAP and lesion lists
│   ├── marketing/             landing sections and the Grad-CAM lens
│   └── brand/                 logo
├── config/                    site constants, navigation, demo samples
├── hooks/                     use-hotkey, use-hydrated
├── app/api/tavus/           server routes for "Talk to Dr Raj" (holds the Tavus key)
├── components/explainer/     Dr Raj card, button and call dialog
├── lib/
│   ├── explainer.ts           de-identified result facts, consent list, context text, validation
│   ├── server/tavus.ts        server-only Tavus client
│   ├── heatmap-peaks.ts       attention peaks from the Grad-CAM image
│   ├── types.ts               §5 contract types (keep in sync with FastAPI)
│   ├── api/                   index.ts picks mock or http; http.ts = real endpoints
│   ├── store.ts               analyze responses + history (localStorage)
│   ├── selectors.ts           outcome and dashboard stats
│   ├── clinical.ts            severity / band / referral labels, plain-language text
│   └── quality.ts             browser quality heuristic used by the mock
└── mocks/                     PLACEHOLDER model, seed screenings, en/hi/mr report templates
scripts/generate-assets.py     derives round fundus crops, heatmaps, Ben Graham images and icons
public/                        samples, mock heatmaps, generated images
```

## Sharing and home screen

`src/app/opengraph-image.jpg` is the link preview (WhatsApp, Slack, X) and `src/app/manifest.ts` makes the app installable ("Add to home screen") with its own icon and shortcuts to New screening and Review queue. Set `NEXT_PUBLIC_SITE_URL` in production so previews point at the real domain. Both images are regenerated by `npm run assets`.

## Talk to Dr Raj (Tavus AI explainer avatar)

On a result (and from the report page), **Talk to Dr Raj** opens a live video call with an AI avatar that explains the result to the patient in English, Hindi or Marathi and answers questions. Built on [Tavus](https://docs.tavus.io) Conversational Video (a "PAL" persona plus a "face").

**Safety and privacy**
- Dr Raj always discloses he is an AI, not a doctor; he never diagnoses, never changes the recommendation, never guesses a grade for deferred cases, and sends anyone with sudden vision loss / flashes / a curtain over their vision to an eye hospital. These rules live in the persona prompt (`scripts/tavus/create-dr-raj.mjs`) and in the per-call context.
- Only de-identified result facts are sent (grade or "deferred", confidence, recommendation, risk band, named lesions, top factors as sentences). **Never** the name, patient reference, screening ID or the eye photo. The consent screen shows the exact list before the call starts.
- Calls are capped at 5 minutes with captions on, and are ended when the dialog closes or the page is left.

**How it is wired**
- The browser calls this app's own route handlers, `POST /api/tavus/conversations` (start) and `POST /api/tavus/conversations/:id/end`. They run on the Next.js server, read `TAVUS_API_KEY` from the server environment, validate the facts strictly (`parseFacts`) and build the context text server-side. **The key never reaches the browser.** This is the only server code in the frontend; it is not the FastAPI backend.
- The call is embedded with an `<iframe>` (camera, microphone, autoplay).

**Set up (once)**
```bash
cp .env.example .env.local            # then fill in:
# TAVUS_API_KEY=...                     from the Tavus dashboard
# TAVUS_FACE_ID=...                     the avatar face you want Dr Raj to use
npm run tavus:create-dr-raj           # creates the Dr Raj persona, prints TAVUS_PAL_ID
# TAVUS_PAL_ID=...                      paste it into .env.local, restart the app
```
Without these variables the button still works and shows a clear "not set up yet" screen.

**Before a public deployment:** the start route spends Tavus credits, so put it behind your login / clinic auth and add rate limiting. It needs a Node server (`next start`, Vercel, etc.), not a static export. `TAVUS_API_BASE` can point at a mock Tavus server for testing.

## Capture device and live capture coach

Fundus images for the pilot come from an **ESP32 IR camera**. Three ways in on `/screen`:

- **Live capture with coach** (frontend only). Uses this device's camera, or the ESP32-CAM MJPEG stream (e.g. `http://192.168.4.1:81/stream`, remembered on the device). Four times a second it runs the same quality measures as the gate (Laplacian focus, brightness, field of view) on the circle in the middle of the frame, shows one plain hint ("Too dark: switch on the IR light", "Centre the retina inside the circle"…), and auto-captures the circle once the image has stayed gradable for about a second. The capture then goes through the normal quality gate.
  - The device camera needs HTTPS or `localhost` (browser rule). On a phone over plain http, use *Phone camera app* instead.
  - The ESP32 stream must send `Access-Control-Allow-Origin: *`, or the browser can show it but not read it; the coach says so explicitly. If the app is served over HTTPS, browsers block `http://` streams.
- **Upload image** for files copied off the camera.
- **Phone camera app** (native capture) on phones.

IR captures are monochrome; the heuristic works on luminance, so they are gated the same way.

## Mock mode (placeholder data)

Every number in mock mode is a placeholder, not model output.

- **Quality check** really runs the blueprint §7 heuristics in the browser (Laplacian variance, brightness, field-of-view coverage). Thresholds are tuned only on the four sample images.
- **Analyze** picks a scenario from the file name: `*uncertain*` → defer, `*clean*` / `*normal*` → grade 0, `*mild*` → grade 1, anything else → referable grade 3. Biomarker probability, fusion and SHAP come from a fake logistic formula in `src/mocks/model.ts`, so the form inputs really change the output.
- **Demo samples on /screen:** Referable DR, Uncertain (defers), Clean retina (grade 0 but moderate risk from biomarkers), Blurry + dark (blocked by the quality gate). `/screen?sample=npdr|uncertain|clean|blurry` preloads one.
- *Reset demo* on the dashboard (or in ⌘K) restores the seed data.

## Contract notes for the backend

- **Image-only fallback:** the UI treats `risk.biomarker_prob: null` (or missing) as "no biomarkers, image-only" and labels it that way. Please return `null` there rather than a number.
- **`uncertainty.reason` codes the UI knows:** `low_model_confidence`, `high_uncertainty`, `out_of_distribution`, `ungradable_after_retake`. Any other string is shown as-is.
- **`issues` codes:** `blur`, `low_illumination`, `overexposed`, `field_of_view`, each with a recapture tip.
- **Lesion `type` values:** `microaneurysm`, `hemorrhage`, `hard_exudate`, `soft_exudate`, `neovascularization`.
- **`heatmap`:** a base64 PNG, with or without a `data:` prefix. A transparent RGBA heatmap looks best because it is blended with `mix-blend-screen`.
- **No list endpoints yet:** history and the review queue live in the browser (`lib/store.ts`). If you add `GET /api/screenings`, swap it in there.
- Severity → referral interval text and the band thresholds (0.33 / 0.66) in `lib/clinical.ts` are placeholders. Confirm them with a clinician.

Hindi and Marathi texts are drafts. Have a native speaker and a clinician check them. Fundus images are public domain (National Eye Institute, NIH); see `public/images/LICENSES.md`. The statistics on `/about` cite their sources on the page; re-check them before using them in a pitch.

## Screenshots

| | |
|---|---|
| ![Dashboard](docs/screenshots/01-dashboard.png) | ![New screening](docs/screenshots/02-new-screening.png) |
| ![Analysing](docs/screenshots/03-analysing.png) | ![Referable result](docs/screenshots/04-result-referable.png) |
| ![What-if](docs/screenshots/06-what-if.png) | ![Report in Hindi](docs/screenshots/07-report-hindi.png) |
| ![Review queue](docs/screenshots/09-review-queue.png) | ![Review: all clear](docs/screenshots/10-review-all-clear.png) |
| ![Landing page](docs/screenshots/12-landing.png) | ![Command menu](docs/screenshots/13-command-menu.png) |
