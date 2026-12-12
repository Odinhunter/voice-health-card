import { z } from "zod";

/**
 * The consultation plan: what was wrong, which medicines, what to do next.
 * One schema is shared by the server (to validate what the AI returns) and the
 * browser (to validate what it stores), so both sides agree on the shape.
 */

export const TIMINGS = ["morning", "afternoon", "evening", "night"] as const;
export type Timing = (typeof TIMINGS)[number];

export const FOODS = ["before_food", "after_food", "with_food", "empty_stomach"] as const;
export type Food = (typeof FOODS)[number];

export const SPEAKERS = ["doctor", "patient", "chemist", "family", "unknown"] as const;
export type Speaker = (typeof SPEAKERS)[number];

/**
 * How sure we are of a medicine's name.
 * - verified: matched the prescription photo
 * - unverified: no photo to check against
 * - unclear: did not match the photo, or the AI could not back it with the transcript
 */
export const NAME_STATUSES = ["verified", "unverified", "unclear"] as const;

const shortText = (max: number) => z.string().trim().min(1).max(max);

export const MedicineSchema = z.object({
  id: z.string().min(1).max(64),
  name: shortText(80),
  strength: shortText(40).nullable(),
  /** Amount per dose as written on the prescription, e.g. "4 ml" or "2 tab". */
  dose: shortText(40).nullable().optional(),
  timing: z.array(z.enum(TIMINGS)).max(4),
  food: z.enum(FOODS).nullable(),
  days: z.number().int().min(1).max(3650).nullable(),
  nameStatus: z.enum(NAME_STATUSES),
  /**
   * When the family compared an unclear name with the paper prescription and
   * said it matches. nameStatus keeps the app's own verdict, so a later doctor
   * still sees that the name was unclear. Never set by the server.
   */
  checkedAt: z.number().int().positive().optional(),
  /**
   * Matching against the list of common medicines (all optional, so visits
   * saved before the list existed still load):
   * - heardAs: what speech recognition wrote, when the list suggested another spelling
   * - salt: what the matched medicine contains, e.g. "Levocetirizine + Montelukast"
   * - candidates: up to three close products when it could not tell which one
   * - similarTo: another medicine in this plan with the same name or a shared salt
   */
  heardAs: shortText(80).nullable().optional(),
  salt: shortText(200).nullable().optional(),
  candidates: z.array(z.object({ name: shortText(80), salt: shortText(200) })).max(3).optional(),
  similarTo: shortText(80).nullable().optional(),
});
export type Medicine = z.infer<typeof MedicineSchema>;

export const PlanSchema = z.object({
  forWhom: shortText(40),
  speaker: z.enum(SPEAKERS),
  problem: shortText(200).nullable(),
  problemLocal: shortText(300).nullable(),
  medicines: z.array(MedicineSchema).max(12),
  nextStep: shortText(200).nullable(),
  nextStepLocal: shortText(300).nullable(),
});
export type Plan = z.infer<typeof PlanSchema>;

/** Only the doctor's own words count as doctor-said. Anyone else is patient-said. */
export function isDoctorSaid(speaker: Speaker): boolean {
  return speaker === "doctor";
}

/** Keeps timings in the order of the day and drops duplicates. */
export function sortTimings(timings: readonly Timing[]): Timing[] {
  return TIMINGS.filter((t) => timings.includes(t));
}

const UNIT_ALIASES: Record<string, string> = {
  mg: "mg", milligram: "mg", milligrams: "mg", milligramme: "mg",
  mcg: "mcg", microgram: "mcg", micrograms: "mcg", "µg": "mcg",
  g: "g", gm: "g", gram: "g", grams: "g",
  ml: "ml", millilitre: "ml", millilitres: "ml", milliliter: "ml", milliliters: "ml",
  iu: "iu", unit: "iu", units: "iu",
  tab: "tab", tabs: "tab", tablet: "tab", tablets: "tab",
  cap: "cap", caps: "cap", capsule: "cap", capsules: "cap",
};

/** Splits "5 mg" (or "5 milligrams") into a number and a short unit. */
export function parseStrength(strength: string): { amount: string; unit: string | null } | null {
  const match = strength.trim().match(/^(\d+(?:\.\d+)?)\s*([a-zA-Zµ%]+)?$/);
  if (!match) return null;
  const raw = match[2]?.toLowerCase() ?? null;
  return { amount: match[1], unit: raw ? (UNIT_ALIASES[raw] ?? raw) : null };
}

/** "5 milligrams" -> "5 mg"; anything unrecognised is kept as said. */
export function normalizeStrength(strength: string): string {
  const parsed = parseStrength(strength);
  if (!parsed) return strength.trim();
  if (!parsed.unit) return parsed.amount;
  const known = Object.values(UNIT_ALIASES).includes(parsed.unit);
  // Known units in their short form ("4 ML" -> "4 ml"); anything else kept as written.
  if (!known) return strength.trim();
  return `${parsed.amount} ${parsed.unit === "iu" ? "IU" : parsed.unit}`;
}

/** Days left in a course that started at `startedAt`, or null if no length was said. */
export function daysLeft(m: Medicine, startedAt: number, now: number): number | null {
  if (m.days === null) return null;
  const elapsed = Math.floor((startOfDay(now) - startOfDay(startedAt)) / DAY_MS);
  return Math.max(0, m.days - elapsed);
}

export const DAY_MS = 24 * 60 * 60 * 1000;

export function startOfDay(ms: number): number {
  const d = new Date(ms);
  d.setHours(0, 0, 0, 0);
  return d.getTime();
}
