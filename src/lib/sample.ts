import type { LanguageCode } from "./languages";
import type { Plan } from "./plan";
import type { Visit } from "./types";
import sampleContent from "./sample-content.json";
import { DAY_MS } from "./plan";
import { SAMPLE_DOCTOR_AUDIO, SAMPLE_DOCTOR_TEXT, SAMPLE_NEXT_STEP, SAMPLE_PRESCRIPTION_IMAGE, SAMPLE_PROBLEM } from "./sample-constants";

/**
 * The sample consultation used when no API key is set. Everything here is made
 * up. Its audio is generated once by scripts/generate-sample.ts and committed
 * under public/sample/, so judges hear real Sarvam voices without a key.
 */

export {
  SAMPLE_DOCTOR_AUDIO,
  SAMPLE_DOCTOR_TEXT,
  SAMPLE_PRESCRIPTION_IMAGE,
  SAMPLE_REPLY_AUDIO,
  SAMPLE_REPLY_ENGLISH,
  SAMPLE_REPLY_TEXT,
} from "./sample-constants";

type Localized = Record<string, { problem: string; nextStep: string }>;

/** The sample plan, with the problem and next step in the chosen language. */
export function samplePlan(language: LanguageCode): Plan {
  const local = (sampleContent as { content: Localized }).content[language];
  return {
    forWhom: "self",
    speaker: "doctor",
    problem: SAMPLE_PROBLEM,
    problemLocal: language === "en-IN" ? null : (local?.problem ?? null),
    medicines: [
      { id: "sample-amlodipine", name: "Amlodipine", strength: "5 mg", timing: ["night"], food: null, days: 30, nameStatus: "verified" },
      // On the sample photo this line is illegible, so the name cannot be checked.
      { id: "sample-metformin", name: "Metformin", strength: "500 mg", timing: ["morning", "night"], food: "after_food", days: 30, nameStatus: "unclear" },
    ],
    nextStep: SAMPLE_NEXT_STEP,
    nextStepLocal: language === "en-IN" ? null : (local?.nextStep ?? null),
  };
}

/** The sample plan after the simulated reply moves Amlodipine to the morning. */
export function samplePlanCorrected(language: LanguageCode): Plan {
  const plan = samplePlan(language);
  return {
    ...plan,
    medicines: plan.medicines.map((m) => (m.name === "Amlodipine" ? { ...m, timing: ["morning"] } : m)),
  };
}

/** "Fever and cough" in each language (not native-reviewed). */
const FEVER_AND_COUGH: Record<LanguageCode, string | null> = {
  "en-IN": null,
  "hi-IN": "बुखार और खांसी",
  "bn-IN": "জ্বর আর কাশি",
  "mr-IN": "ताप आणि खोकला",
  "ta-IN": "காய்ச்சல் மற்றும் இருமல்",
  "te-IN": "జ్వరం మరియు దగ్గు",
  "od-IN": "ଜ୍ୱର ଓ କାଶ",
  "gu-IN": "તાવ અને ખાંસી",
};

/** An earlier, patient-reported visit so the history and doctor card are not empty. */
export function sampleEarlierVisit(now: number, personId: string, language: LanguageCode): Visit {
  return {
    id: "sample-earlier-visit",
    personId,
    createdAt: now - 62 * DAY_MS,
    plan: {
      forWhom: "self",
      speaker: "patient",
      problem: "Fever and cough",
      problemLocal: FEVER_AND_COUGH[language],
      medicines: [
        { id: "sample-azithromycin", name: "Azithromycin", strength: "500 mg", timing: ["morning"], food: null, days: 3, nameStatus: "verified" },
        { id: "sample-paracetamol", name: "Paracetamol", strength: "650 mg", timing: ["morning", "afternoon", "night"], food: "after_food", days: 3, nameStatus: "verified" },
      ],
      nextStep: null,
      nextStepLocal: null,
    },
    transcript: "",
    english: "",
    language,
    audio: null,
    audioType: null,
    sample: true,
  };
}

/** Localized text for the sample family's older visits (not native-reviewed). */
type Lines = Record<LanguageCode, string | null>;
const THROAT_AND_BP: Lines = {
  "en-IN": null,
  "hi-IN": "गले में संक्रमण, ब्लड प्रेशर थोड़ा ज़्यादा",
  "bn-IN": "গলায় সংক্রমণ, রক্তচাপ একটু বেশি",
  "mr-IN": "घशाचा संसर्ग, रक्तदाब थोडा जास्त",
  "ta-IN": "தொண்டை தொற்று, இரத்த அழுத்தம் சற்று அதிகம்",
  "te-IN": "గొంతు ఇన్ఫెక్షన్, రక్తపోటు కొంచెం ఎక్కువ",
  "od-IN": "ଗଳା ସଂକ୍ରମଣ, ରକ୍ତଚାପ ଟିକେ ବେଶି",
  "gu-IN": "ગળામાં ચેપ, બ્લડ પ્રેશર થોડું વધારે",
};
const RECHECK_BP: Lines = {
  "en-IN": null,
  "hi-IN": "तीन महीने बाद फिर से ब्लड प्रेशर जाँच करवाएँ",
  "bn-IN": "তিন মাস পরে আবার রক্তচাপ মাপান",
  "mr-IN": "तीन महिन्यांनी पुन्हा रक्तदाब तपासा",
  "ta-IN": "மூன்று மாதங்களில் மீண்டும் இரத்த அழுத்தம் பரிசோதிக்கவும்",
  "te-IN": "మూడు నెలల తర్వాత మళ్ళీ రక్తపోటు చూపించుకోండి",
  "od-IN": "ତିନି ମାସ ପରେ ପୁଣି ରକ୍ତଚାପ ଯାଞ୍ଚ କରାନ୍ତୁ",
  "gu-IN": "ત્રણ મહિના પછી ફરી બ્લડ પ્રેશર તપાસાવો",
};
const ACIDITY: Lines = {
  "en-IN": null,
  "hi-IN": "एसिडिटी",
  "bn-IN": "অম্বল",
  "mr-IN": "ॲसिडिटी",
  "ta-IN": "அசிடிட்டி",
  "te-IN": "ఎసిడిటీ",
  "od-IN": "ଏସିଡିଟି",
  "gu-IN": "એસિડિટી",
};
const COME_BACK: Lines = {
  "en-IN": null,
  "hi-IN": "दो हफ़्ते में ठीक न हो तो फिर आएँ",
  "bn-IN": "দু সপ্তাহে না সারলে আবার আসুন",
  "mr-IN": "दोन आठवड्यांत बरे न वाटल्यास पुन्हा या",
  "ta-IN": "இரண்டு வாரங்களில் சரியாகவில்லை என்றால் மீண்டும் வாருங்கள்",
  "te-IN": "రెండు వారాల్లో తగ్గకపోతే మళ్ళీ రండి",
  "od-IN": "ଦୁଇ ସପ୍ତାହରେ ଭଲ ନ ହେଲେ ପୁଣି ଆସନ୍ତୁ",
  "gu-IN": "બે અઠવાડિયામાં સારું ન થાય તો ફરી આવો",
};

function historyVisit(id: string, personId: string, createdAt: number, language: LanguageCode, plan: Omit<Plan, "forWhom" | "speaker">): Visit {
  return {
    id,
    personId,
    createdAt,
    plan: { forWhom: "self", speaker: "doctor", ...plan },
    transcript: "",
    english: "",
    language,
    audio: null,
    audioType: null,
    sample: true,
  };
}

/**
 * Two older doctor visits for the phone holder, so the doctor card shows a real
 * history: a finished antibiotic course with a borderline blood pressure that
 * leads to today's visit, and a finished acidity course. All made up.
 */
export function sampleHistory(now: number, personId: string, language: LanguageCode): Visit[] {
  return [
    historyVisit("sample-history-acidity", personId, now - 41 * DAY_MS, language, {
      problem: "Acidity",
      problemLocal: ACIDITY[language],
      medicines: [
        { id: "sample-pantoprazole", name: "Pantoprazole", strength: "40 mg", timing: ["morning"], food: "empty_stomach", days: 14, nameStatus: "verified" },
      ],
      nextStep: "Come back if it does not get better in two weeks",
      nextStepLocal: COME_BACK[language],
    }),
    historyVisit("sample-history-throat", personId, now - 128 * DAY_MS, language, {
      problem: "Throat infection, blood pressure a little high",
      problemLocal: THROAT_AND_BP[language],
      medicines: [
        { id: "sample-amoxicillin", name: "Amoxicillin", strength: "500 mg", timing: ["morning", "afternoon", "night"], food: "after_food", days: 5, nameStatus: "verified" },
      ],
      nextStep: "Check blood pressure again in three months",
      nextStepLocal: RECHECK_BP[language],
    }),
  ];
}

/**
 * The sample consultation as already saved five days ago, so the sample family
 * opens on a real first screen (a next dose, a "please check"). Running the
 * sample again saves a newer copy, which takes its place in the schedule.
 */
/** One sample consultation per person: running it again replaces the earlier one. */
export function sampleVisitId(personId: string): string {
  return `sample-visit-${personId}`;
}

export function sampleSavedVisit(now: number, personId: string, language: LanguageCode): Visit {
  return {
    id: sampleVisitId(personId),
    personId,
    createdAt: now - 5 * DAY_MS,
    plan: samplePlan(language),
    transcript: SAMPLE_DOCTOR_TEXT,
    english: "",
    language,
    audio: null,
    audioType: null,
    audioUrl: SAMPLE_DOCTOR_AUDIO,
    photoUrl: SAMPLE_PRESCRIPTION_IMAGE,
    sample: true,
  };
}
