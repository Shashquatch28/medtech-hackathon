/* Landing page copy. Numbers are either cited public statistics (see SOURCES),
   design targets, or placeholder demo outputs. Never model results. */

export const STATS = [
  { value: "537M", label: "adults live with diabetes worldwide", source: 1 },
  { value: "1 in 3", label: "people with diabetes have some retinopathy", source: 2 },
  { value: "95%", label: "of severe vision loss is preventable with early detection and timely treatment", source: 3 },
];

export const SOURCES = [
  "International Diabetes Federation, IDF Diabetes Atlas, 10th edition (2021).",
  "Yau JWY et al. Global prevalence and major risk factors of diabetic retinopathy. Diabetes Care 2012;35:556–564 (pooled prevalence of any DR 34.6%).",
  "National Eye Institute (NIH), Diabetic Retinopathy: early detection, timely treatment and follow-up care.",
];

export const TECH = ["APTOS 2019", "Messidor-2", "IDRiD", "EyeQ", "EfficientNet-B0", "Grad-CAM++", "MC-dropout", "SHAP", "FastAPI"];

export const FAQ = [
  {
    q: "Is RetinaProof a diagnosis?",
    a: "No. It is a screening aid. It tells a screener whether a patient should see an ophthalmologist and how urgently, in plain language. Every result needs clinical confirmation, and deferred cases are graded by a specialist before any decision.",
  },
  {
    q: "Which camera does it work with?",
    a: "The pilot captures fundus images on an ESP32 IR camera module; a phone with a fundus adapter or any fundus camera file also works. Every image goes through the same quality gate before grading.",
  },
  {
    q: "What happens when the photo is bad?",
    a: "The quality gate runs before any grading. Blur (Laplacian variance), illumination and field-of-view checks block ungradable photos and tell the screener how to retake them. A bad photo can never produce a false “all clear”.",
  },
  {
    q: "How does it decide to defer?",
    a: "The model runs 20–30 stochastic forward passes (Monte Carlo dropout) and is calibrated with temperature scaling. When the passes disagree or calibrated confidence falls below the threshold, it abstains and routes the case to the review queue instead of guessing.",
  },
  {
    q: "Do I need the patient's lab results?",
    a: "No. Every biomarker is optional. With HbA1c, blood pressure, lipids or kidney markers the image score is fused with a systemic risk model; without them the result is image-only and labelled as such.",
  },
  {
    q: "Which languages are supported?",
    a: "Patient summaries and referral letters are generated in English, Hindi and Marathi. The Hindi and Marathi templates are drafts under review by native speakers and clinicians.",
  },
];

export const ROADMAP = [
  { phase: "Now", title: "Build set", items: ["DR detection + ICDR severity grade", "Grad-CAM++ lesion localisation", "Systemic biomarker fusion", "Defer / abstention protocol", "Image-quality gating", "Modifiable-risk what-if", "SHAP risk reasoning"] },
  { phase: "Next", title: "Reach", items: ["Multilingual report (en / hi / mr)", "Offline, on-device inference", "External validation on Messidor-2"] },
  { phase: "Later", title: "Platform", items: ["Care-gap closure: referral tracking + reminders", "Referable DME detection", "Fairness audit across age, sex and subgroups"] },
];
