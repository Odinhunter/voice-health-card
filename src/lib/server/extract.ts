import "server-only";
import { z } from "zod";
import {
  isLatinName,
  quoteFound,
  supportsDays,
  supportsDoctor,
  supportsFood,
  supportsStrength,
  supportsTiming,
} from "@/lib/evidence";
import { languageInfo, type LanguageCode } from "@/lib/languages";
import { FOODS, PlanSchema, SPEAKERS, TIMINGS, normalizeStrength, sortTimings, type Plan } from "@/lib/plan";
import { categoriesFor } from "@/lib/medicine-match";
import { flagSimilar, resolveMedicine, type Matcher } from "@/lib/medicine-resolve";
import { chatJson } from "./sarvam";
import { clean, nullableString, quote } from "./ai-shapes";
import { matchFromList } from "./catalogue";
import { ensurePlanLanguage } from "./plan-language";

/**
 * Turns a transcript into a structured plan. The AI returns each value with the
 * exact words it came from; verifyPlan() keeps only values those words support.
 */


const MEDICINE_SCHEMA = {
  type: "object",
  additionalProperties: false,
  required: ["name", "name_quote", "strength", "strength_quote", "timing", "timing_quote", "food", "food_quote", "days", "days_quote"],
  properties: {
    name: { type: "string" },
    name_quote: nullableString,
    strength: nullableString,
    strength_quote: nullableString,
    timing: { type: "array", items: { type: "string", enum: [...TIMINGS] } },
    timing_quote: nullableString,
    food: { type: ["string", "null"], enum: [...FOODS, null] },
    food_quote: nullableString,
    days: { type: ["integer", "null"] },
    days_quote: nullableString,
  },
};

const PLAN_SCHEMA = {
  type: "object",
  additionalProperties: false,
  required: [
    "is_consultation", "speaker", "speaker_quote", "for_whom", "for_whom_quote", "problem", "problem_local",
    "problem_quote", "medicines", "next_step", "next_step_local", "next_step_quote",
  ],
  properties: {
    is_consultation: { type: "boolean" },
    speaker: { type: "string", enum: [...SPEAKERS] },
    speaker_quote: nullableString,
    for_whom: { type: "string" },
    for_whom_quote: nullableString,
    problem: nullableString,
    problem_local: nullableString,
    problem_quote: nullableString,
    medicines: { type: "array", items: MEDICINE_SCHEMA },
    next_step: nullableString,
    next_step_local: nullableString,
    next_step_quote: nullableString,
  },
};

// What we accept back from the AI. Anything else is treated as a failed call.
const q = quote;
const RawMedicine = z.object({
  name: z.string().max(120),
  name_quote: q,
  strength: z.string().max(60).nullable(),
  strength_quote: q,
  timing: z.array(z.enum(TIMINGS)).max(8),
  timing_quote: q,
  food: z.enum(FOODS).nullable(),
  food_quote: q,
  days: z.number().int().nullable(),
  days_quote: q,
});
export const RawPlan = z.object({
  is_consultation: z.boolean(),
  speaker: z.enum(SPEAKERS),
  speaker_quote: q,
  for_whom: z.string().max(60),
  for_whom_quote: q,
  problem: z.string().max(300).nullable(),
  problem_local: z.string().max(400).nullable(),
  problem_quote: q,
  medicines: z.array(RawMedicine).max(20),
  next_step: z.string().max(300).nullable(),
  next_step_local: z.string().max(400).nullable(),
  next_step_quote: q,
});
export type RawPlan = z.infer<typeof RawPlan>;

function systemPrompt(language: LanguageCode): string {
  const lang = languageInfo(language).name;
  return [
    "You read the transcript of someone speaking at the end of a doctor's visit in India and extract the plan.",
    "The speaker may be the doctor, the patient, a chemist or a family member, often mixing English with an Indian language.",
    "Rules:",
    "- Use only what was said. Never add advice, a dose, a time of day, food instructions or a duration that was not said.",
    "- For every value, copy into the matching *_quote field the exact words from the transcript (or from the English translation) that say it. Copy them character for character. If something was not said, set the value and its quote to null.",
    "- For strength, timing, food, days and speaker, copy the quote from the English translation whenever there is one, so it can be checked in any spoken language.",
    "- speaker: 'doctor' only if the speaker says they are the doctor. Otherwise use what they say, or 'unknown'.",
    "- for_whom: 'self' unless they say it is for someone else (for example 'mother', 'father', 'son'). Write it in English.",
    "- Medicine names: write in English letters exactly as said or written (for example 'Amlodipine', 'Dolo 650'). Never translate them.",
    "- strength: number and unit, for example '5 mg', '500 mg', '10 ml'.",
    "- timing: the times of day said. 'Twice a day' means morning and night; 'three times a day' means morning, afternoon and night. 'Once a day' with no time said means an empty list.",
    "- days: the course length as a number of days ('a week' = 7, 'a month' = 30).",
    "- problem and next_step: short and plain, in English.",
    `- problem_local and next_step_local: the same meaning in simple spoken ${lang} for the patient, in ${lang} script. problem_local must be a short noun phrase with no verb, because it is spoken inside the sentence "You have ___". No brackets. Keep everyday English medical words people use (like BP or sugar) if that is how people say it.`,
    "- is_consultation: false if the speech is not about a consultation (silence, noise, a question, small talk). Then leave medicines empty.",
  ].join("\n");
}

export async function extractPlan(
  key: string,
  input: { transcript: string; english: string; language: LanguageCode },
): Promise<{ plan: Plan; isConsultation: boolean; dropped: string[] }> {
  const raw = await chatJson(
    key,
    [
      { role: "system", content: systemPrompt(input.language) },
      {
        role: "user",
        content: `Transcript:\n${input.transcript}\n\nEnglish translation:\n${input.english}`,
      },
    ],
    "consultation_plan",
    PLAN_SCHEMA,
  );
  const parsed = RawPlan.safeParse(raw);
  if (!parsed.success) throw new Error("The AI returned an unexpected shape.");
  const verified = verifyPlan(parsed.data, [input.transcript, input.english], () => crypto.randomUUID(), matchFromList);
  // Whatever language the doctor spoke, the plan's words end up in the person's language.
  return { ...verified, plan: await ensurePlanLanguage(key, verified.plan, input.language) };
}

/**
 * Keeps only values backed by a real quote. Pure, so it is unit tested without
 * calling the AI. `dropped` lists what was removed, for logging and tests.
 */
export function verifyPlan(raw: RawPlan, sources: string[], newId: () => string, match?: Matcher) {
  const dropped: string[] = [];
  const keep = <T>(value: T | null, quote: string | null, ok: (quote: string) => boolean, label: string): T | null => {
    if (value === null) return null;
    if (quote && quoteFound(quote, sources) && ok(quote)) return value;
    dropped.push(label);
    return null;
  };
  const always = () => true;

  const speakerIsDoctor = raw.speaker === "doctor"
    ? keep("doctor" as const, raw.speaker_quote, supportsDoctor, "speaker") !== null
    : false;
  const speaker = raw.speaker === "doctor" ? (speakerIsDoctor ? "doctor" : "unknown") : raw.speaker;

  const forWhomRaw = clean(raw.for_whom, 40)?.toLowerCase() ?? "self";
  const forWhom = forWhomRaw === "self" ? "self" : (keep(forWhomRaw, raw.for_whom_quote, always, "for_whom") ?? "self");

  const problem = keep(clean(raw.problem, 200), raw.problem_quote, always, "problem");
  const nextStep = keep(clean(raw.next_step, 200), raw.next_step_quote, always, "next_step");

  const medicines = raw.is_consultation
    ? raw.medicines.slice(0, 12).flatMap((m, i) => {
        const name = clean(m.name, 80);
        if (!name) return [];
        const nameBacked = quoteFound(m.name_quote, sources);
        if (!nameBacked) dropped.push(`medicines[${i}].name_quote`);
        const strengthRaw = clean(m.strength, 40);
        const days = m.days !== null && m.days >= 1 && m.days <= 3650 ? m.days : null;
        return [{
          id: newId(),
          name,
          strength: keep(strengthRaw ? normalizeStrength(strengthRaw) : null, m.strength_quote, (qt) => supportsStrength(qt, strengthRaw ?? ""), `medicines[${i}].strength`),
          timing: keep(m.timing.length > 0 ? sortTimings(m.timing) : null, m.timing_quote, supportsTiming, `medicines[${i}].timing`) ?? [],
          food: keep(m.food, m.food_quote, supportsFood, `medicines[${i}].food`),
          days: keep(days, m.days_quote, (qt) => supportsDays(qt, days ?? 0), `medicines[${i}].days`),
          // Without a prescription photo nothing is verified yet; a name we
          // cannot find in the transcript, or not in English letters, is unclear.
          nameStatus: nameBacked && isLatinName(name) ? ("unverified" as const) : ("unclear" as const),
        }];
      })
    : [];

  // Names are extracted as heard (backed by a quote), then matched to the
  // list of common medicines in code. Two extracted names that turn out to be
  // the same medicine are flagged for the family, never merged silently.
  const categories = categoriesFor(problem);
  const checked = match ? flagSimilar(medicines.map((m) => resolveMedicine(m, match, categories))) : medicines;

  const plan = PlanSchema.parse({
    forWhom,
    speaker,
    problem,
    problemLocal: problem ? clean(raw.problem_local, 300) : null,
    medicines: checked,
    nextStep,
    nextStepLocal: nextStep ? clean(raw.next_step_local, 300) : null,
  });
  return { plan, isConsultation: raw.is_consultation, dropped };
}
