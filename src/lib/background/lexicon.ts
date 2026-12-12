import { normalize } from "@/lib/evidence";

/**
 * Words people actually use for common long-term illnesses, allergies and
 * operations, in English, Hinglish and the app's eight languages, mapped to
 * one English name for the doctor card.
 *
 * A spoken item whose words match an entry gets that entry's English name
 * from here, not from the AI, so "sugar" always reaches the doctor as
 * "Diabetes". Anything not in the list keeps the AI's English and is marked
 * as AI-named (code null).
 *
 * The non-English words were written by a non-native speaker and need native
 * review; a missing word only means the AI's label is used instead.
 */

export interface LexEntry {
  code: string;
  en: string;
  words: readonly string[];
}

export const CONDITIONS: readonly LexEntry[] = [
  {
    code: "diabetes",
    en: "Diabetes",
    words: [
      "diabetes", "diabetic", "sugar", "suger", "shugar", "madhumeh", "शुगर", "शूगर", "सुगर", "मधुमेह", "डायबिटीज", "डायबिटीज़",
      "ডায়াবেটিস", "সুগার", "মধুমেহ", "डायबेटिस", "साखर", "சர்க்கரை", "சுகர்", "நீரிழிவு", "షుగర్", "మధుమేహం", "డయాబెటిస్",
      "ମଧୁମେହ", "ସୁଗାର", "ଡାଇବେଟିସ", "ડાયાબિટીસ", "સુગર", "મધુમેહ",
    ],
  },
  {
    code: "hypertension",
    en: "High blood pressure",
    words: [
      "bp", "b p", "blood pressure", "high bp", "hypertension", "pressure", "बीपी", "बी पी", "ब्लड प्रेशर", "रक्तचाप", "हाई बीपी",
      "প্রেশার", "রক্তচাপ", "বিপি", "रक्तदाब", "பிபி", "ரத்த அழுத்தம்", "பிரஷர்", "బీపీ", "రక్తపోటు", "ବିପି", "ରକ୍ତଚାପ", "બીપી", "બ્લડ પ્રેશર",
    ],
  },
  {
    code: "thyroid",
    en: "Thyroid disorder",
    words: ["thyroid", "thyroids", "hypothyroid", "hypothyroidism", "थायराइड", "थाइराइड", "থাইরয়েড", "थायरॉईड", "தைராய்டு", "థైరాయిడ్", "ଥାଇରଏଡ", "થાઇરોઇડ"],
  },
  {
    code: "asthma",
    en: "Asthma",
    words: ["asthma", "dama", "दमा", "अस्थमा", "সাঁস", "হাঁপানি", "दमा", "ஆஸ்துமா", "ఆస్తమా", "ଆଜ୍ମା", "દમ", "અસ્થમા"],
  },
  {
    code: "heart",
    en: "Heart disease",
    words: ["heart", "heart disease", "heart problem", "dil", "दिल", "हृदय", "हार्ट", "হার্ট", "হৃদরোগ", "हृदयरोग", "இதய", "ஹார்ட்", "గుండె", "హార్ట్", "ହୃଦ", "ହାର୍ଟ", "હૃદય", "હાર્ટ"],
  },
  {
    code: "kidney",
    en: "Kidney disease",
    words: ["kidney", "किडनी", "गुर्दा", "गुर्दे", "কিডনি", "मूत्रपिंड", "கிட்னி", "சிறுநீரக", "కిడ్నీ", "ମୂତ୍ରାଶୟ", "କିଡନୀ", "કિડની"],
  },
  {
    code: "arthritis",
    en: "Joint pain (arthritis)",
    words: [
      "arthritis", "joint pain", "knee pain", "gathiya", "गठिया", "जोड़ों का दर्द", "जोड़ों", "घुटने", "घुटनों", "বাত", "গাঁটে ব্যথা",
      "सांधेदुखी", "मूटदुखी", "மூட்டு வலி", "కీళ్ల నొప్పి", "ଗଣ୍ଠି ବାତ", "સાંધાનો દુખાવો", "ઘૂંટણ",
    ],
  },
  { code: "cholesterol", en: "High cholesterol", words: ["cholesterol", "कोलेस्ट्रॉल", "कोलेस्ट्रोल", "কোলেস্টেরল", "கொலஸ்ட்ரால்", "కొలెస్ట్రాల్", "କୋଲେଷ୍ଟ୍ରଲ", "કોલેસ્ટ્રોલ"] },
  { code: "epilepsy", en: "Epilepsy (fits)", words: ["epilepsy", "fits", "seizure", "seizures", "mirgi", "मिर्गी", "দৌরা", "মৃগী", "फिट्स", "வலிப்பு", "మూర్ఛ", "ମୃଗୀ", "વાઈ"] },
  { code: "tb", en: "Tuberculosis", words: ["tb", "t b", "tuberculosis", "टीबी", "क्षय", "যক্ষ্মা", "টিবি", "காசநோய்", "టీబీ", "ଯକ୍ଷ୍ମା", "ટીબી"] },
  { code: "copd", en: "COPD (long-term lung disease)", words: ["copd", "lung disease", "फेफड़े", "फेफड़ों"] },
  { code: "cancer", en: "Cancer", words: ["cancer", "कैंसर", "ক্যান্সার", "कर्करोग", "புற்றுநோய்", "క్యాన్సర్", "କର୍କଟ", "કેન્સર"] },
  { code: "stroke", en: "Stroke (paralysis)", words: ["stroke", "paralysis", "lakwa", "लकवा", "पैरालिसिस", "স্ট্রোক", "পক্ষাঘাত", "पक्षाघात", "பக்கவாதம்", "పక్షవాతం", "ପକ୍ଷାଘାତ", "લકવો"] },
  { code: "migraine", en: "Migraine", words: ["migraine", "माइग्रेन", "মাইগ্রেন", "மைக்ரேன்", "మైగ్రేన్", "માઇગ્રેન"] },
  { code: "anaemia", en: "Anaemia", words: ["anaemia", "anemia", "khoon ki kami", "खून की कमी", "एनीमिया", "রক্তাল্পতা", "ரத்த சோகை", "రక్తహీనత", "ରକ୍ତହୀନତା", "લોહીની ઉણપ"] },
  { code: "liver", en: "Liver disease", words: ["liver", "लिवर", "लीवर", "जिगर", "লিভার", "கல்லீரல்", "లివర్", "ଲିଭର", "લીવર"] },
  { code: "depression", en: "Depression or anxiety", words: ["depression", "anxiety", "डिप्रेशन", "तनाव", "অবসাদ", "மன அழுத்தம்", "డిప్రెషన్"] },
  { code: "acidity", en: "Acidity (long-term)", words: ["acidity", "gastric", "gas", "एसिडिटी", "गैस", "অম্বল", "அசிடிட்டி", "ఎసిడిటీ", "ଏସିଡିଟି", "એસિડિટી"] },
];

export const ALLERGENS: readonly LexEntry[] = [
  { code: "sulfa", en: "Sulfa drugs", words: ["sulfa", "sulpha", "sulfonamide", "सल्फा"] },
  { code: "penicillin", en: "Penicillin", words: ["penicillin", "amoxicillin", "amoxycillin", "पेनिसिलिन"] },
  { code: "painkiller", en: "Painkillers (NSAIDs)", words: ["painkiller", "painkillers", "pain killer", "aspirin", "ibuprofen", "diclofenac", "brufen", "combiflam", "दर्द की गोली", "पेनकिलर"] },
  { code: "antibiotic", en: "An antibiotic (name not said)", words: ["antibiotic", "antibiotics", "एंटीबायोटिक"] },
  { code: "injection", en: "An injection (name not said)", words: ["injection", "इंजेक्शन", "সুই", "ஊசி", "ఇంజెక్షన్", "ଇଞ୍ଜେକସନ", "ઇન્જેક્શન"] },
  { code: "peanut", en: "Peanuts", words: ["peanut", "peanuts", "moongphali", "मूंगफली", "চিনাবাদাম", "शेंगदाणे", "வேர்க்கடலை", "వేరుశెనగ", "ଚିନାବାଦାମ", "મગફળી"] },
  { code: "egg", en: "Egg", words: ["egg", "eggs", "anda", "अंडा", "अंडे", "ডিম", "अंडी", "முட்டை", "గుడ్డు", "ଅଣ୍ଡା", "ઈંડા"] },
  { code: "milk", en: "Milk", words: ["milk", "doodh", "दूध", "দুধ", "பால்", "పాలు", "ଦୁଧ", "દૂધ"] },
  { code: "seafood", en: "Fish or seafood", words: ["fish", "prawn", "prawns", "seafood", "machli", "मछली", "মাছ", "चिंगरी", "மீன்", "చేప", "ମାଛ", "માછલી"] },
  { code: "dust", en: "Dust", words: ["dust", "धूल", "ধুলো", "தூசி", "దుమ్ము", "ଧୂଳି", "ધૂળ"] },
];

export const PROCEDURES: readonly LexEntry[] = [
  { code: "cataract", en: "Cataract operation", words: ["cataract", "motiyabind", "मोतियाबिंद", "ছানি", "மோதியாபிந்து", "கண்புரை", "కంటిశుక్లం", "ମୋତିଆବିନ୍ଦୁ", "મોતિયો"] },
  { code: "appendix", en: "Appendix removed", words: ["appendix", "अपेंडिक्स", "অ্যাপেন্ডিক্স", "அப்பெண்டிக்ஸ்", "అపెండిక్స్", "એપેન્ડિક્સ"] },
  { code: "csection", en: "Caesarean delivery", words: ["c section", "caesarean", "cesarean", "operation se delivery", "सिजेरियन", "সিজার", "சிசேரியன்", "సిజేరియన్", "ସିଜେରିଆନ", "સિઝેરિયન"] },
  { code: "gallbladder", en: "Gallbladder removed", words: ["gallbladder", "gall bladder", "pathri", "पथरी", "पित्त", "পিত্তথলি", "பித்தப்பை", "పిత్తాశయం"] },
  { code: "hernia", en: "Hernia operation", words: ["hernia", "हर्निया", "হার্নিয়া", "ஹெர்னியா", "హెర్నియా", "હર્નિયા"] },
  { code: "angioplasty", en: "Heart stent (angioplasty)", words: ["stent", "angioplasty", "angiography", "स्टेंट", "एंजियोप्लास्टी", "স্টেন্ট", "ஸ்டென்ட்", "స్టెంట్"] },
  { code: "bypass", en: "Heart bypass surgery", words: ["bypass", "बायपास", "बाईपास", "বাইপাস", "பைபாஸ்", "బైపాస్"] },
  { code: "kneereplacement", en: "Knee replacement", words: ["knee replacement", "घुटने का ऑपरेशन", "घुटना बदला"] },
  { code: "kidneystone", en: "Kidney stone treatment", words: ["kidney stone", "stone", "पथरी का ऑपरेशन", "गुर्दे की पथरी"] },
  { code: "hysterectomy", en: "Uterus removed (hysterectomy)", words: ["hysterectomy", "uterus", "बच्चेदानी", "गर्भाशय"] },
];

/** Each entry named in the text, with the word that named it, in the order they are first said. */
export function findHits(text: string, list: readonly LexEntry[]): Array<{ code: string; word: string }> {
  const norm = ` ${normalize(text)} `;
  const hits: Array<{ code: string; at: number; word: string }> = [];
  for (const entry of list) {
    let best = -1;
    let word = "";
    for (const w of entry.words) {
      const nw = normalize(w);
      if (!nw) continue;
      // Short words must stand alone ("bp", "tb", "gas", "दिल"); longer ones may carry an ending
      // (Indian scripts attach them: "शुगरवाला", "சர்க்கரைநோய்").
      const at = nw.length <= 4 ? norm.indexOf(` ${nw} `) : norm.indexOf(nw);
      if (at >= 0 && (best < 0 || at < best)) {
        best = at;
        word = nw;
      }
    }
    if (best >= 0) hits.push({ code: entry.code, at: best, word });
  }
  return hits.sort((a, b) => a.at - b.at).map(({ code, word }) => ({ code, word }));
}

/** The codes whose words appear in the text, in the order they are first said. */
export function findCodes(text: string, list: readonly LexEntry[]): string[] {
  return findHits(text, list).map((h) => h.code);
}

export function entryFor(code: string | null, list: readonly LexEntry[]): LexEntry | null {
  return code ? (list.find((e) => e.code === code) ?? null) : null;
}

/** The illnesses offered as chips, in order. */
export const CONDITION_CHIPS = ["diabetes", "hypertension", "thyroid", "asthma", "heart", "kidney", "arthritis"] as const;
/** Illnesses offered as chips for parents and siblings. */
export const FAMILY_CHIPS = ["diabetes", "hypertension", "heart", "cancer", "stroke"] as const;
