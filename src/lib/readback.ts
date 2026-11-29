import { fill, strings } from "@/i18n";
import type { LanguageCode } from "./languages";
import { parseStrength, sortTimings, type Medicine, type Plan } from "./plan";

/**
 * Builds the spoken read-back from the structured plan using fixed phrases per
 * language. No AI writes this text, so it cannot drop a medicine, change a dose
 * or translate a medicine name. Names are always spoken as written.
 */

const UNIT_KEYS = {
  mg: "say.unit.mg",
  mcg: "say.unit.mcg",
  g: "say.unit.g",
  ml: "say.unit.ml",
  iu: "say.unit.iu",
  tab: "say.unit.tab",
  cap: "say.unit.cap",
} as const;

export function spokenStrength(strength: string, lang: LanguageCode): string {
  const parsed = parseStrength(strength);
  if (!parsed) return strength;
  if (!parsed.unit) return parsed.amount;
  const key = UNIT_KEYS[parsed.unit as keyof typeof UNIT_KEYS];
  return key ? `${parsed.amount} ${strings(lang)[key]}` : `${parsed.amount} ${parsed.unit}`;
}

/**
 * One medicine as a single flowing phrase: "Amlodipine 5 mg at night for 30
 * days". Every comma makes the voice stop, so commas are kept only around a
 * part that was not said, where the break helps it stand out.
 */
export function medicineSentence(m: Medicine, lang: LanguageCode): string {
  const s = strings(lang);
  const details: { text: string; missing: boolean }[] = [];
  const add = (text: string, missing = false) => details.push({ text, missing });

  add(m.name);
  if (m.strength) add(spokenStrength(m.strength, lang));
  else add(s["say.strengthMissing"], true);
  // The amount per dose, when the prescription says it ("4 ml", "2 tab").
  if (m.dose) add(spokenStrength(m.dose, lang));

  const timings = sortTimings(m.timing);
  if (timings.length > 0) add(timings.map((t) => s[`say.when.${t}`]).join(` ${s["say.and"]} `));
  else add(s["say.timingMissing"], true);

  if (m.food) add(s[`say.food.${m.food}`]);

  if (m.days === 1) add(s["say.dayOne"]);
  else if (m.days !== null) add(fill(s["say.days"], { n: m.days }));
  else add(s["say.daysMissing"], true);

  const text = details
    .map((d, i) => (i === 0 ? d.text : `${d.missing || details[i - 1].missing ? "," : ""} ${d.text}`))
    .join("");
  return fill(s["say.medicine"], { details: text });
}

function lowerFirst(text: string): string {
  // Keep acronyms like "BP" or "TB" as they are.
  if (text.length > 1 && text[1] === text[1].toUpperCase() && /[A-Z]/.test(text[1])) return text;
  return text.charAt(0).toLowerCase() + text.slice(1);
}

/** Drops trailing full stops (., ।, ॥) so a template's own punctuation is not doubled. */
function trimEnd(text: string): string {
  return text.replace(/[\s.।॥!]+$/u, "");
}

/** The local-language wording if we have it, otherwise the English wording. */
function localOr(local: string | null, english: string | null, lang: LanguageCode): string | null {
  if (lang === "en-IN") return english ? trimEnd(lowerFirst(english)) : null;
  const text = local ?? english;
  return text ? trimEnd(text) : null;
}

export function readbackText(plan: Plan, lang: LanguageCode): string {
  const s = strings(lang);
  const parts: string[] = [];

  const problem = localOr(plan.problemLocal, plan.problem, lang);
  if (problem) parts.push(fill(s["say.problem"], { problem }));

  if (plan.medicines.length === 0) parts.push(s["say.noMedicines"]);
  for (const m of plan.medicines) parts.push(medicineSentence(m, lang));

  for (const m of plan.medicines.filter((x) => x.nameStatus === "unclear")) {
    parts.push(fill(s["say.nameUnclear"], { name: m.name }));
  }
  if (plan.medicines.some((m) => m.nameStatus === "unverified")) {
    parts.push(s["say.namesUnchecked"]);
  }

  const step = localOr(plan.nextStepLocal, plan.nextStep, lang);
  if (step) parts.push(fill(s["say.nextStep"], { step }));

  parts.push(s["say.isThisRight"]);
  return parts.join(" ");
}

export function reminderText(m: Medicine, lang: LanguageCode): string {
  const strength = m.strength ? spokenStrength(m.strength, lang) : "";
  return fill(strings(lang)["say.reminder"], { name: m.name, strength }).replace(/\s+/g, " ").trim();
}
