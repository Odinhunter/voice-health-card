import { t } from "@/i18n";
import type { LanguageCode } from "./languages";
import type { Plan } from "./plan";

function safeFormat(lang: LanguageCode, options: Intl.DateTimeFormatOptions, ms: number): string {
  try {
    return new Intl.DateTimeFormat(lang, options).format(ms);
  } catch {
    return new Intl.DateTimeFormat("en-IN", options).format(ms);
  }
}

export const formatDate = (ms: number, lang: LanguageCode) =>
  safeFormat(lang, { day: "numeric", month: "long", year: "numeric" }, ms);

export const formatTime = (ms: number, lang: LanguageCode) =>
  safeFormat(lang, { hour: "numeric", minute: "2-digit" }, ms);

export function formatClock(seconds: number): string {
  const s = Math.max(0, Math.floor(seconds));
  return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, "0")}`;
}

/** One line that sums up a visit: the problem and how many medicines. */
export function gist(plan: Plan, lang: LanguageCode): string {
  const problem = lang === "en-IN" ? plan.problem : (plan.problemLocal ?? plan.problem);
  const count = plan.medicines.length;
  const meds = count === 0 ? null : count === 1 ? t(lang, "medicineOne") : t(lang, "medicineCount", { n: count });
  return [problem, meds].filter(Boolean).join(" · ");
}

export function wordCount(text: string): number {
  return text.trim().split(/\s+/).filter(Boolean).length;
}
