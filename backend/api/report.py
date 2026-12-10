"""Template-based patient summary and referral letter (feature 8).

The Hindi and Marathi wording has not been reviewed by a native-speaking
clinician; get that done before showing it to patients.
"""

from .schemas import ScreeningDetail

TEXT = {
    "en": {
        "demo": "DEMO OUTPUT: no trained model was used. This is not a real result.",
        "disclaimer": "This is a screening aid, not a diagnosis.",
        "p_defer": "The screening could not reach a reliable answer for your photo. Please have an eye specialist examine your eyes.",
        "p_refer": "Your screening found signs that need an eye specialist. Please book an appointment soon, even if your vision feels normal.",
        "p_clear": "Your screening did not find changes that need referral right now. Keep having your eyes checked every year.",
        "p_risk": "Your health readings put you at higher risk. Talk to your doctor about blood sugar and blood pressure control.",
        "subject": "Subject: Diabetic retinopathy screening referral",
        "greeting": "Dear Doctor,",
        "intro": "The following patient was screened on {date} (screening {id}).",
        "grade": "Image finding: {finding}; estimated ICDR grade {severity}; probability of referable DR {probability}.",
        "refer_yes": "referable diabetic retinopathy suspected",
        "refer_no": "no referable diabetic retinopathy detected",
        "defer": "Automated grading was inconclusive ({reason}). Please grade this eye manually.",
        "risk": "Combined risk score {score} ({band}).",
        "factors": "Main biomarker contributors: {factors}.",
        "please": "Kindly evaluate at your earliest convenience.",
        "routine": "Routine annual screening is suggested unless clinically indicated otherwise.",
        "bands": {"low": "low", "moderate": "moderate", "high": "high"},
    },
    "hi": {
        "demo": "डेमो आउटपुट: कोई प्रशिक्षित मॉडल उपयोग नहीं हुआ। यह वास्तविक परिणाम नहीं है।",
        "disclaimer": "यह केवल जाँच में सहायता है, रोग का निदान नहीं।",
        "p_defer": "आपकी तस्वीर से पक्का नतीजा नहीं निकल सका। कृपया किसी नेत्र विशेषज्ञ से अपनी आँखों की जाँच कराएँ।",
        "p_refer": "आपकी जाँच में ऐसे संकेत मिले हैं जिन्हें नेत्र विशेषज्ञ को दिखाना ज़रूरी है। नज़र ठीक लगे तब भी जल्दी अपॉइंटमेंट लें।",
        "p_clear": "आपकी जाँच में अभी रेफ़रल लायक बदलाव नहीं मिले। हर साल आँखों की जाँच कराते रहें।",
        "p_risk": "आपके स्वास्थ्य आँकड़ों के अनुसार आपका जोखिम अधिक है। ब्लड शुगर और रक्तचाप नियंत्रण के बारे में डॉक्टर से बात करें।",
        "subject": "विषय: डायबिटिक रेटिनोपैथी जाँच रेफ़रल",
        "greeting": "आदरणीय डॉक्टर,",
        "intro": "निम्न रोगी की जाँच {date} को की गई (स्क्रीनिंग {id})।",
        "grade": "तस्वीर का निष्कर्ष: {finding}; अनुमानित ICDR ग्रेड {severity}; रेफ़र करने योग्य DR की संभावना {probability}।",
        "refer_yes": "रेफ़र करने योग्य डायबिटिक रेटिनोपैथी की आशंका",
        "refer_no": "रेफ़र करने योग्य डायबिटिक रेटिनोपैथी नहीं मिली",
        "defer": "स्वचालित ग्रेडिंग अनिर्णायक रही ({reason})। कृपया इस आँख की स्वयं ग्रेडिंग करें।",
        "risk": "संयुक्त जोखिम स्कोर {score} ({band})।",
        "factors": "मुख्य बायोमार्कर कारक: {factors}।",
        "please": "कृपया शीघ्र जाँच करें।",
        "routine": "चिकित्सकीय कारण न हो तो सालाना नियमित जाँच का सुझाव है।",
        "bands": {"low": "कम", "moderate": "मध्यम", "high": "अधिक"},
    },
    "mr": {
        "demo": "डेमो आउटपुट: प्रशिक्षित मॉडेल वापरलेले नाही. हा खरा निकाल नाही.",
        "disclaimer": "ही केवळ तपासणीसाठी मदत आहे, रोगनिदान नाही.",
        "p_defer": "तुमच्या फोटोवरून खात्रीशीर निष्कर्ष काढता आला नाही. कृपया नेत्रतज्ज्ञांकडून डोळे तपासून घ्या.",
        "p_refer": "तुमच्या तपासणीत नेत्रतज्ज्ञांना दाखवण्याची गरज असलेली लक्षणे आढळली आहेत. दृष्टी ठीक वाटत असली तरी लवकर अपॉइंटमेंट घ्या.",
        "p_clear": "तुमच्या तपासणीत सध्या रेफरलची गरज असलेले बदल आढळले नाहीत. दरवर्षी डोळे तपासत राहा.",
        "p_risk": "तुमच्या आरोग्य नोंदींनुसार धोका जास्त आहे. रक्तातील साखर आणि रक्तदाब नियंत्रणाबद्दल डॉक्टरांशी बोला.",
        "subject": "विषय: डायबेटिक रेटिनोपॅथी तपासणी रेफरल",
        "greeting": "आदरणीय डॉक्टर,",
        "intro": "खालील रुग्णाची तपासणी {date} रोजी करण्यात आली (स्क्रीनिंग {id}).",
        "grade": "फोटोवरील निष्कर्ष: {finding}; अंदाजे ICDR श्रेणी {severity}; रेफर करण्याजोग्या DR ची शक्यता {probability}.",
        "refer_yes": "रेफर करण्याजोग्या डायबेटिक रेटिनोपॅथीचा संशय",
        "refer_no": "रेफर करण्याजोगी डायबेटिक रेटिनोपॅथी आढळली नाही",
        "defer": "स्वयंचलित श्रेणीकरण अनिर्णित राहिले ({reason}). कृपया या डोळ्याचे स्वतः श्रेणीकरण करा.",
        "risk": "एकत्रित धोका गुण {score} ({band}).",
        "factors": "मुख्य बायोमार्कर घटक: {factors}.",
        "please": "कृपया लवकरात लवकर तपासणी करावी.",
        "routine": "वैद्यकीय कारण नसल्यास वार्षिक नियमित तपासणी सुचवली आहे.",
        "bands": {"low": "कमी", "moderate": "मध्यम", "high": "जास्त"},
    },
}


def build_report(record: ScreeningDetail, language: str) -> tuple[str, str]:
    t = TEXT[language]
    result = record.result
    deferred = result.uncertainty.defer

    # A report leaves the app, so nothing derived from the placeholder risk model goes in it.
    placeholder = result.risk.biomarker_model == "placeholder"

    summary = [t["p_defer"] if deferred else t["p_refer" if result.dr_grade.referable else "p_clear"]]
    if result.risk.band == "high" and result.risk.biomarker_model == "trained":
        summary.append(t["p_risk"])
    summary.append(t["disclaimer"])

    letter = [
        t["subject"],
        "",
        t["greeting"],
        "",
        t["intro"].format(date=record.created_at[:10], id=result.screening_id),
    ]
    if deferred:
        # A deferred case must not carry a grade a reader might act on.
        letter.append(t["defer"].format(reason=result.uncertainty.reason))
    else:
        letter.append(
            t["grade"].format(
                finding=t["refer_yes" if result.dr_grade.referable else "refer_no"],
                severity=result.dr_grade.severity,
                probability=f"{result.dr_grade.probability:.0%}",
            )
        )
        if not placeholder:
            letter.append(
                t["risk"].format(
                    score=f"{result.risk.fused_score:.2f}", band=t["bands"][result.risk.band]
                )
            )
    values = record.biomarkers.model_dump(exclude_none=True)
    top = [f"{f.factor}={values[f.factor]}" for f in result.explanations.shap[:3] if f.factor in values]
    if top and result.risk.biomarker_model == "trained":
        letter.append(t["factors"].format(factors=", ".join(top)))
    needs_visit = deferred or result.dr_grade.referable
    letter += ["", t["please" if needs_visit else "routine"], "", t["disclaimer"]]

    if result.mode == "demo":
        summary.insert(0, t["demo"])
        letter = [t["demo"], "", *letter]
    return "\n".join(summary), "\n".join(letter)
