export type Grade = 0 | 1 | 2 | 3 | 4 | "ug";

export const ICDR: Record<string, { short: string; label: string; hi: string; tone: "s0" | "s1" | "s2" | "s3" | "s4" | "ug"; color: string; referral: string; referralHi: string; referable: boolean }> = {
  "0": { short: "0", label: "No apparent DR", hi: "कोई रेटिनोपैथी नहीं", tone: "s0", color: "var(--color-sev-0)", referral: "Rescreen in 12 months", referralHi: "12 महीने बाद फिर जाँच", referable: false },
  "1": { short: "1", label: "Mild NPDR", hi: "हल्की रेटिनोपैथी", tone: "s1", color: "var(--color-sev-1)", referral: "Rescreen in 6-12 months", referralHi: "6-12 महीने में फिर जाँच", referable: false },
  "2": { short: "2", label: "Moderate NPDR", hi: "मध्यम रेटिनोपैथी", tone: "s2", color: "var(--color-sev-2)", referral: "Eye doctor within 3 months", referralHi: "3 महीने में आँख के डॉक्टर को दिखाएँ", referable: true },
  "3": { short: "3", label: "Severe NPDR", hi: "गंभीर रेटिनोपैथी", tone: "s3", color: "var(--color-sev-3)", referral: "Eye doctor within 4 weeks", referralHi: "4 हफ्ते में आँख के डॉक्टर को दिखाएँ", referable: true },
  "4": { short: "4", label: "Proliferative DR", hi: "प्रोलिफ़ेरेटिव रेटिनोपैथी", tone: "s4", color: "var(--color-sev-4)", referral: "Same week, urgent", referralHi: "इसी हफ्ते, तुरंत", referable: true },
  ug: { short: "UG", label: "Ungradable", hi: "फोटो साफ़ नहीं", tone: "ug", color: "var(--color-sev-ug)", referral: "Retake photo or refer", referralHi: "फिर से फोटो लें", referable: false },
};

export const gradeMeta = (g: Grade) => ICDR[String(g)];
