# Diabetic Retinopathy Project — Feature List

_Living doc, maintained across the build. Numbers are stable IDs — refer to features by number._
_Status tags: [CORE] must-ship · [DIFF] locked differentiator · [BUILD] committed · [REACH] build if time · [PARK] backlog / future-work_

## Build set (committed)
1. **DR detection + severity grade** [CORE] — fundus image → referable / not-referable (primary output) + 0–4 severity grade (secondary).
2. **Lesion-localizing interpretability** [CORE] — Grad-CAM heatmap showing where the model looks (microaneurysms, hemorrhages, exudates).
3. **Systemic biomarker fusion** [DIFF] — combine HbA1c, BP, diabetes duration, lipids, renal markers with the image to risk-stratify patients whose retina still looks clean.
4. **Defer / abstention protocol** [DIFF] — model estimates its own uncertainty and routes low-confidence cases to a human instead of guessing.
5. **Image-quality gating** [BUILD] — check the capture is gradable (focus, illumination, field) before scoring; ungradable → recapture or defer. (Direct defense against bad-image false negatives.)
6. **Modifiable-risk "what-if"** [BUILD] — show how predicted risk drops if HbA1c / BP / weight improve, turning the score into a prevention nudge.
7. **Explainable risk reasoning** [BUILD] — SHAP on the biomarker model + named lesion callouts, so the output says *why* in plain terms.

## Reach (build if time)
8. **Multilingual report** [REACH] — auto patient summary + clinician referral letter in English / Hindi / Marathi.
9. **Offline / edge-capable** [REACH] — lightweight model runs on-device without internet, for low-resource settings.

## Backlog / future work
10. **Care-gap closure** [PARK] — generate referral + track whether the patient completed follow-up (reminders).
11. **Referable DME detection** [PARK] — flag diabetic macular edema alongside DR (the main vision-threatening component).
12. **Fairness audit** [PARK] — report performance across age / sex / subgroups to surface bias.
