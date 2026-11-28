import type { LanguageCode } from "./languages";
import type { Plan } from "./plan";
import type { Visit } from "./types";
import sampleContent from "./sample-content.json";
import { DAY_MS } from "./plan";
import { SAMPLE_NEXT_STEP, SAMPLE_PROBLEM } from "./sample-constants";

/**
 * The sample consultation used when no API key is set. Everything here is made
 * up. Its audio is generated once by scripts/generate-sample.ts and committed
 * under public/sample/, so judges hear real Sarvam voices without a key.
 */

export {
  SAMPLE_DOCTOR_AUDIO,
  SAMPLE_DOCTOR_TEXT,
  SAMPLE_NEXT_STEP,
  SAMPLE_PATIENT,
  SAMPLE_PRESCRIPTION_IMAGE,
  SAMPLE_PROBLEM,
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

/** An earlier, patient-reported visit so the history and doctor card are not empty. */
export function sampleEarlierVisit(now: number): Visit {
  return {
    id: "sample-earlier-visit",
    createdAt: now - 62 * DAY_MS,
    plan: {
      forWhom: "self",
      speaker: "patient",
      problem: "Fever and cough",
      problemLocal: null,
      medicines: [
        { id: "sample-azithromycin", name: "Azithromycin", strength: "500 mg", timing: ["morning"], food: null, days: 3, nameStatus: "verified" },
        { id: "sample-paracetamol", name: "Paracetamol", strength: "650 mg", timing: ["morning", "afternoon", "night"], food: "after_food", days: 3, nameStatus: "verified" },
      ],
      nextStep: null,
      nextStepLocal: null,
    },
    transcript: "",
    english: "",
    language: "hi-IN",
    audio: null,
    audioType: null,
    sample: true,
  };
}
