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
