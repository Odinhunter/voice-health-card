import "server-only";
import { z } from "zod";
import { languageInfo, type LanguageCode } from "@/lib/languages";
import { dropLocalForEnglish, hasGaps, inLanguage, languageGaps } from "@/lib/plan-language";
import { PlanSchema, type Plan } from "@/lib/plan";
import { clean, nullableString } from "./ai-shapes";
import { chatJson } from "./sarvam";

/**
 * Puts the plan's problem and next step into the right languages: English in
 * the English fields, and the person's own language in the local fields. Runs
 * only when a field is in the wrong language (for example the doctor spoke
 * Gujarati to someone set to Hindi), so most visits make no extra call.
 *
 * It translates wording that was already backed by the transcript; it never
 * adds a fact. If the translation fails or comes back in the wrong script,
 * the field is left as it was rather than guessed.
 */

const SCHEMA = {
  type: "object",
  additionalProperties: false,
  required: ["problem_en", "next_step_en", "problem_local", "next_step_local"],
  properties: {
    problem_en: nullableString,
    next_step_en: nullableString,
    problem_local: nullableString,
    next_step_local: nullableString,
  },
};

/** Naming the script stops the model copying the wording it was given in another one. */
const SCRIPT_NAME: Record<LanguageCode, string> = {
  "hi-IN": "Devanagari",
  "mr-IN": "Devanagari",
  "bn-IN": "Bengali",
  "gu-IN": "Gujarati",
  "od-IN": "Odia",
  "ta-IN": "Tamil",
  "te-IN": "Telugu",
  "en-IN": "Latin",
};

const Reply = z.object({
  problem_en: z.string().max(300).nullable(),
  next_step_en: z.string().max(300).nullable(),
  problem_local: z.string().max(400).nullable(),
  next_step_local: z.string().max(400).nullable(),
});

export async function ensurePlanLanguage(key: string, plan: Plan, lang: LanguageCode): Promise<Plan> {
  // Up to two passes: if the first leaves a field in the wrong language (for
  // example the English wording itself was not English), the second translates
  // from the now-clean English. Anything still wrong is dropped, never shown.
  let current = plan;
  for (let pass = 0; pass < 2; pass++) {
    const gaps = languageGaps(current, lang);
    if (!hasGaps(gaps)) break;
    current = await translateOnce(key, current, lang, gaps);
  }
  return clearWrong(current, lang, languageGaps(current, lang));
}

async function translateOnce(key: string, plan: Plan, lang: LanguageCode, gaps: ReturnType<typeof languageGaps>): Promise<Plan> {
  const target = languageInfo(lang).name;
  const local = lang !== "en-IN";
  try {
    const raw = await chatJson(
      key,
      [
        {
          role: "system",
          content: [
            "You translate two short notes from a doctor's visit in India. Translate only; never add, remove or change any medical detail.",
            "Keep medicine names, numbers and everyday English medical words people use (like BP or sugar) as they are.",
            "problem_en and next_step_en: plain English.",
            local
              ? `problem_local and next_step_local: the same meaning in simple spoken ${target}, written in ${SCRIPT_NAME[lang]} script (never in any other script). problem_local is a short noun phrase with no verb, spoken inside "You have ___".`
              : "problem_local and next_step_local: null.",
            "If a note is null, return null for both of its fields.",
          ].join("\n"),
        },
        {
          role: "user",
          // The English wording is the reliable source (it was checked against the
          // transcript); the other wording is used only when the English is missing.
          content: JSON.stringify({
            problem: plan.problem && inLanguage(plan.problem, "en-IN") ? plan.problem : (plan.problemLocal ?? plan.problem),
            next_step: plan.nextStep && inLanguage(plan.nextStep, "en-IN") ? plan.nextStep : (plan.nextStepLocal ?? plan.nextStep),
          }),
        },
      ],
      "plan_translation",
      SCHEMA,
      1200,
    );
    const r = Reply.safeParse(raw);
    if (!r.success) return plan;
    const pick = (value: string | null, wanted: LanguageCode, max: number) => {
      const text = clean(value, max);
      return text && inLanguage(text, wanted) ? text : null;
    };
    const next: Plan = { ...plan };
    if (gaps.problem) next.problem = pick(r.data.problem_en, "en-IN", 200) ?? plan.problem;
    if (gaps.nextStep) next.nextStep = pick(r.data.next_step_en, "en-IN", 200) ?? plan.nextStep;
    if (gaps.problemLocal) next.problemLocal = pick(r.data.problem_local, lang, 300) ?? plan.problemLocal;
    if (gaps.nextStepLocal) next.nextStepLocal = pick(r.data.next_step_local, lang, 300) ?? plan.nextStepLocal;
    return PlanSchema.parse(next);
  } catch {
    // Translation is a finishing step; a failed call leaves the plan for the next pass.
    return plan;
  }
}

function clearWrong(plan: Plan, lang: LanguageCode, gaps: ReturnType<typeof languageGaps>): Plan {
  return dropLocalForEnglish(
    {
      ...plan,
      problemLocal: gaps.problemLocal ? null : plan.problemLocal,
      nextStepLocal: gaps.nextStepLocal ? null : plan.nextStepLocal,
    },
    lang,
  );
}
