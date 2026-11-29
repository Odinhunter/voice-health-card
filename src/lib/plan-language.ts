import type { LanguageCode } from "./languages";
import type { Plan } from "./plan";

/**
 * Checks that a plan's words are in the right language before anyone sees
 * them. The doctor may speak Gujarati to a Hindi-speaking patient, or Hindi
 * when the person's language is English; what is saved and shown must still
 * be in the person's language (and the English fields in English).
 *
 * Detection is by script. Latin letters are always allowed inside an Indian-
 * language sentence, because medicine names, numbers and words like BP stay
 * as they are. Hindi and Marathi share a script, so they are not told apart.
 */

const SCRIPT: Record<Exclude<LanguageCode, "en-IN">, RegExp> = {
  "hi-IN": /[ऀ-ॿ]/,
  "mr-IN": /[ऀ-ॿ]/,
  "bn-IN": /[ঀ-৿]/,
  "gu-IN": /[઀-૿]/,
  "od-IN": /[଀-୿]/,
  "ta-IN": /[஀-௿]/,
  "te-IN": /[ఀ-౿]/,
};

const INDIC = /[ऀ-෿]/g;

/** True if the text is written in this language's script (English: no Indian script at all). */
export function inLanguage(text: string, lang: LanguageCode): boolean {
  const indic = text.match(INDIC) ?? [];
  if (lang === "en-IN") return indic.length === 0;
  // An Indian-language field written only in English letters was never translated.
  if (indic.length === 0) return false;
  const script = SCRIPT[lang];
  const own = indic.filter((ch) => script.test(ch)).length;
  return own / indic.length >= 0.9;
}

export type LanguageGaps = {
  problem: boolean;
  nextStep: boolean;
  problemLocal: boolean;
  nextStepLocal: boolean;
};

/** Which of the plan's text fields are in the wrong language for this person. */
export function languageGaps(plan: Plan, lang: LanguageCode): LanguageGaps {
  const local = lang !== "en-IN";
  return {
    problem: !!plan.problem && !inLanguage(plan.problem, "en-IN"),
    nextStep: !!plan.nextStep && !inLanguage(plan.nextStep, "en-IN"),
    problemLocal: local && !!plan.problem && !(plan.problemLocal && inLanguage(plan.problemLocal, lang)),
    nextStepLocal: local && !!plan.nextStep && !(plan.nextStepLocal && inLanguage(plan.nextStepLocal, lang)),
  };
}

export function hasGaps(gaps: LanguageGaps): boolean {
  return gaps.problem || gaps.nextStep || gaps.problemLocal || gaps.nextStepLocal;
}

/** For a person whose language is English there is no second wording to keep. */
export function dropLocalForEnglish(plan: Plan, lang: LanguageCode): Plan {
  return lang === "en-IN" ? { ...plan, problemLocal: null, nextStepLocal: null } : plan;
}
