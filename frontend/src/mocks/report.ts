/* Mock /api/report: template text in en / hi / mr. Translations are drafts:
   have a native speaker and a clinician check them before real use. */
import type { ReportLanguage, ReportResponse, ScreeningRecord } from "@/lib/types";
import { REFERRAL, SEVERITY, FACTOR, lesionMeta } from "@/lib/clinical";

const fmtDate = (iso: string, lang: ReportLanguage) =>
  new Date(iso).toLocaleDateString(lang === "en" ? "en-IN" : lang === "hi" ? "hi-IN" : "mr-IN", { day: "numeric", month: "long", year: "numeric" });

export function mockReport(rec: ScreeningRecord, lang: ReportLanguage): ReportResponse {
  const r = rec.result;
  const sev = r.dr_grade.severity;
  const b = rec.biomarkers;
  const date = fmtDate(rec.created_at, lang);
  const defer = r.uncertainty.defer;
  const referable = r.dr_grade.referable;
  const sevName = lang === "en" ? SEVERITY[sev].label : SEVERITY[sev][lang];
  const interval = REFERRAL[sev][lang];

  const summary = {
    en: defer
      ? `Your eye photo was checked on ${date}. The computer could not give a confident answer, so an eye specialist will look at your photo. You will be contacted with the result. This does not mean something is wrong.`
      : referable
        ? `Your eye photo was checked on ${date}. The screening found signs of diabetic eye disease (${sevName}). Please see an eye specialist ${interval.replace("Ophthalmologist ", "")}. Keeping your blood sugar (HbA1c) and blood pressure under control can slow this down. This is a screening result, not a final diagnosis.`
        : `Your eye photo was checked on ${date}. No signs were found that need an eye specialist right now (${sevName}). ${interval}. Keep your blood sugar and blood pressure under control. This is a screening result, not a final diagnosis.`,
    hi: defer
      ? `${date} को आपकी आँख की फोटो की जाँच की गई। कंप्यूटर पक्का जवाब नहीं दे सका, इसलिए आँखों के विशेषज्ञ डॉक्टर आपकी फोटो देखेंगे। परिणाम के लिए आपसे संपर्क किया जाएगा। इसका मतलब यह नहीं है कि कुछ गड़बड़ है।`
      : referable
        ? `${date} को आपकी आँख की फोटो की जाँच की गई। जाँच में डायबिटीज़ से होने वाली आँख की बीमारी के लक्षण मिले हैं (${sevName})। कृपया ${interval} आँखों के विशेषज्ञ डॉक्टर को दिखाएँ। ब्लड शुगर (HbA1c) और ब्लड प्रेशर को नियंत्रण में रखने से यह बीमारी धीमी हो सकती है। यह स्क्रीनिंग का परिणाम है, अंतिम निदान नहीं।`
        : `${date} को आपकी आँख की फोटो की जाँच की गई। अभी आँखों के विशेषज्ञ को दिखाने की ज़रूरत वाले कोई लक्षण नहीं मिले (${sevName})। ${interval}। ब्लड शुगर और ब्लड प्रेशर नियंत्रण में रखें। यह स्क्रीनिंग का परिणाम है, अंतिम निदान नहीं।`,
    mr: defer
      ? `${date} रोजी तुमच्या डोळ्याच्या फोटोची तपासणी झाली. संगणकाला खात्रीशीर उत्तर देता आले नाही, म्हणून नेत्ररोग तज्ज्ञ तुमचा फोटो पाहतील. निकालासाठी तुमच्याशी संपर्क साधला जाईल. याचा अर्थ काहीतरी बिघडले आहे असा नाही.`
      : referable
        ? `${date} रोजी तुमच्या डोळ्याच्या फोटोची तपासणी झाली. तपासणीत मधुमेहामुळे होणाऱ्या डोळ्यांच्या आजाराची लक्षणे आढळली आहेत (${sevName}). कृपया ${interval} नेत्ररोग तज्ज्ञांना भेटा. रक्तातील साखर (HbA1c) आणि रक्तदाब नियंत्रणात ठेवल्यास हा आजार मंदावू शकतो. हा तपासणीचा निकाल आहे, अंतिम निदान नाही.`
        : `${date} रोजी तुमच्या डोळ्याच्या फोटोची तपासणी झाली. सध्या नेत्ररोग तज्ज्ञांकडे जाण्याची गरज असलेली लक्षणे आढळली नाहीत (${sevName}). ${interval}. रक्तातील साखर आणि रक्तदाब नियंत्रणात ठेवा. हा तपासणीचा निकाल आहे, अंतिम निदान नाही.`,
  }[lang];

  const sexWord = { en: b.sex === "F" ? "female" : b.sex === "M" ? "male" : "patient", hi: b.sex === "F" ? "महिला" : b.sex === "M" ? "पुरुष" : "मरीज़", mr: b.sex === "F" ? "महिला" : b.sex === "M" ? "पुरुष" : "रुग्ण" }[lang];
  const lesions = r.explanations.lesions.map((l) => lesionMeta(l.type).label.toLowerCase()).join(", ") || { en: "none detected", hi: "कोई नहीं", mr: "आढळले नाहीत" }[lang];
  const factors = r.explanations.shap.slice(0, 3).map((s) => FACTOR[s.factor]?.label ?? s.factor).join(", ") || "—";
  const vals = [b.hba1c != null && `HbA1c ${b.hba1c}%`, b.systolic_bp != null && `BP ${b.systolic_bp}/${b.diastolic_bp ?? "—"} mmHg`, b.egfr != null && `eGFR ${b.egfr}`].filter(Boolean).join(", ") || "—";
  const p = (x: number) => `${Math.round(x * 100)}%`;
  const ai = `ICDR ${sev} (${SEVERITY[sev].label}), p=${p(r.dr_grade.probability)}, confidence ${p(r.uncertainty.confidence)}`;
  const risk = `${p(r.risk.fused_score)} (${r.risk.band})`;

  const letter = {
    en: `To: Consultant Ophthalmologist
Re: ${defer ? "Specialist grading of a low-confidence screening" : "Referral for diabetic retinopathy assessment"} (Screening ID ${r.screening_id})

Patient: ${b.age ?? "—"}-year-old ${sexWord}, diabetes for ${b.diabetes_duration_years ?? "—"} years${b.on_insulin ? ", on insulin" : ""}.
AI screening: ${referable ? "referable DR" : "not referable"}, ${ai}.${defer ? "\nThe model deferred this case (low confidence); please grade the image directly." : ""}
Lesions flagged: ${lesions}.
Fused systemic risk: ${risk}. Main factors: ${factors}.
Recent values: ${vals}.

Request: dilated fundus examination and management as appropriate. ${REFERRAL[sev].en}.

This result comes from an AI screening aid and needs clinical confirmation.`,
    hi: `सेवा में: नेत्र रोग विशेषज्ञ
विषय: ${defer ? "कम भरोसे वाली स्क्रीनिंग की विशेषज्ञ जाँच" : "डायबिटिक रेटिनोपैथी जाँच हेतु रेफ़रल"} (स्क्रीनिंग ID ${r.screening_id})

मरीज़: ${b.age ?? "—"} वर्ष, ${sexWord}, ${b.diabetes_duration_years ?? "—"} वर्ष से डायबिटीज़${b.on_insulin ? ", इंसुलिन पर" : ""}।
AI स्क्रीनिंग: ${referable ? "रेफ़र करने योग्य DR" : "रेफ़र की ज़रूरत नहीं"}, ${ai}।${defer ? "\nमॉडल को भरोसा कम था, इसलिए केस विशेषज्ञ को भेजा गया है; कृपया फोटो की सीधी जाँच करें।" : ""}
चिह्नित घाव: ${lesions}।
कुल जोखिम: ${risk}। मुख्य कारण: ${factors}।
हाल के मान: ${vals}।

अनुरोध: पुतली फैलाकर आँख के पर्दे की जाँच और आवश्यक उपचार। ${REFERRAL[sev].hi}।

यह परिणाम AI स्क्रीनिंग सहायक से है और इसकी डॉक्टर द्वारा पुष्टि आवश्यक है।`,
    mr: `प्रति: नेत्ररोग तज्ज्ञ
विषय: ${defer ? "कमी खात्रीच्या तपासणीचे तज्ज्ञ मूल्यमापन" : "डायबेटिक रेटिनोपॅथी तपासणीसाठी संदर्भ"} (तपासणी ID ${r.screening_id})

रुग्ण: ${b.age ?? "—"} वर्षे, ${sexWord}, ${b.diabetes_duration_years ?? "—"} वर्षांपासून मधुमेह${b.on_insulin ? ", इन्सुलिन सुरू" : ""}.
AI तपासणी: ${referable ? "संदर्भ आवश्यक DR" : "संदर्भाची गरज नाही"}, ${ai}.${defer ? "\nमॉडेलची खात्री कमी होती, म्हणून केस तज्ज्ञांकडे पाठवली आहे; कृपया फोटोची थेट तपासणी करा." : ""}
आढळलेले दोष: ${lesions}.
एकत्रित जोखीम: ${risk}. मुख्य कारणे: ${factors}.
अलीकडील मूल्ये: ${vals}.

विनंती: बाहुली विस्फारून डोळ्याच्या पडद्याची तपासणी व आवश्यक उपचार. ${REFERRAL[sev].mr}.

हा निकाल AI तपासणी साहाय्यकाकडून आहे आणि डॉक्टरांकडून त्याची पुष्टी आवश्यक आहे.`,
  }[lang];

  return { patient_summary: summary, referral_letter: letter };
}
