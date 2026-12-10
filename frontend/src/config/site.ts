/** Site-wide constants. One place to rename, re-link or re-pitch the product. */
const REPO = "https://github.com/Shashquatch28/medtech-hackathon";

export const site = {
  name: "RetinaProof",
  tagline: "Diabetic retinopathy screening that knows when not to guess.",
  description:
    "Point-of-care diabetic retinopathy screening: a fundus photo and the patient's biomarkers in; a referral decision, fused risk, a Grad-CAM explanation and a defer-to-specialist safety net out.",
  links: {
    repo: REPO,
    blueprint: `${REPO}/blob/main/documentation/blueprint.md`,
    features: `${REPO}/blob/main/documentation/DR-Features.md`,
    imageCredits: "https://www.nei.nih.gov/",
  },
  /** Placeholder clinic identity shown in the app shell until auth exists. */
  workspace: { clinic: "Demo PHC · Pune", role: "Screener" },
} as const;
