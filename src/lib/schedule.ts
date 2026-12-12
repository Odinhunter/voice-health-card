import { DAY_MS, sortTimings, startOfDay, type Food, type Medicine, type Timing } from "./plan";
import type { DoseTaken, MealTimes, Visit } from "./types";

/**
 * Works out reminder times from what was said ("at night, after food") and
 * the patient's usual meal times. Pure functions, so they are unit tested.
 */

export interface Dose {
  key: string;
  visitId: string;
  medicine: Medicine;
  timing: Timing;
  at: number;
}

const EVENING_MINUTES = 18 * 60 + 30;

export function slotMinutes(timing: Timing, food: Food | null, meals: MealTimes): number {
  const meal =
    timing === "morning" ? meals.breakfast
    : timing === "afternoon" ? meals.lunch
    : timing === "evening" ? EVENING_MINUTES
    : meals.dinner;
  if (food === "before_food") return meal - 30;
  if (food === "after_food") return meal + 30;
  if (food === "empty_stomach") return meal - 60;
  return meal;
}

/** The medicines to take now: the latest visit wins when a name repeats. */
export function activeMedicines(visits: readonly Visit[], day: number): Array<{ visit: Visit; medicine: Medicine }> {
  const seen = new Set<string>();
  const out: Array<{ visit: Visit; medicine: Medicine }> = [];
  const newestFirst = [...visits].sort((a, b) => b.createdAt - a.createdAt);
  for (const visit of newestFirst) {
    const start = startOfDay(visit.createdAt);
    if (start > day) continue;
    const dayIndex = Math.round((day - start) / DAY_MS);
    for (const medicine of visit.plan.medicines) {
      const name = medicine.name.toLowerCase();
      if (seen.has(name)) continue;
      seen.add(name);
      if (medicine.days !== null && dayIndex >= medicine.days) continue;
      out.push({ visit, medicine });
    }
  }
  return out;
}

export function dosesForDay(visits: readonly Visit[], dayMs: number, meals: MealTimes): Dose[] {
  const day = startOfDay(dayMs);
  const dateKey = new Date(day).toISOString().slice(0, 10);
  const doses: Dose[] = [];
  for (const { visit, medicine } of activeMedicines(visits, day)) {
    for (const timing of sortTimings(medicine.timing)) {
      const at = new Date(day);
      at.setMinutes(slotMinutes(timing, medicine.food, meals));
      doses.push({ key: `${visit.id}:${medicine.id}:${dateKey}:${timing}`, visitId: visit.id, medicine, timing, at: at.getTime() });
    }
  }
  return doses.sort((a, b) => a.at - b.at || a.medicine.name.localeCompare(b.medicine.name));
}

/** A dose not taken this long after its time counts as missed. */
export const MISSED_AFTER_MS = 3 * 60 * 60 * 1000;

/** Not taken and more than three hours late: shown as missed, but it can still be marked taken. */
export function isMissed(dose: Dose, now: number, done: ReadonlySet<string>): boolean {
  return !done.has(dose.key) && dose.at < now - MISSED_AFTER_MS;
}

/**
 * The dose to show first: the earliest one today that is not taken yet (doses
 * missed more than 3 hours ago drop off), otherwise tomorrow's first dose.
 */
export function nextDose(
  visits: readonly Visit[],
  taken: readonly DoseTaken[],
  now: number,
  meals: MealTimes,
): { dose: Dose; tomorrow: boolean } | null {
  const done = new Set(taken.map((t) => t.key));
  const today = dosesForDay(visits, now, meals).filter((d) => !done.has(d.key) && d.at >= now - MISSED_AFTER_MS);
  if (today.length > 0) return { dose: today[0], tomorrow: false };
  const tomorrow = dosesForDay(visits, now + DAY_MS, meals).filter((d) => !done.has(d.key));
  return tomorrow.length > 0 ? { dose: tomorrow[0], tomorrow: true } : null;
}
