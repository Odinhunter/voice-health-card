import { DAY_MS, isDoctorSaid, sortTimings, startOfDay, type Medicine, type Speaker, type Timing } from "./plan";
import { activeMedicines } from "./schedule";
import type { Visit } from "./types";

/**
 * What the doctor card shows, worked out from the saved visits. Pure, so it is
 * unit tested. The card itself is always in English: it is for the doctor.
 */

export interface CardMedicine {
  key: string;
  name: string;
  strength: string | null;
  dose: string | null;
  timing: Timing[];
  food: Medicine["food"];
  /** Day of the course today (1 = the day it started), or null if no length was said. */
  day: number | null;
  days: number | null;
  startedAt: number;
  speaker: Speaker;
  /** "self", or who else this visit was for ("mother"). */
  forWhom: string;
  nameStatus: Medicine["nameStatus"];
  /** What it contains, if matched against the list of common medicines. */
  salt: string | null;
  /** When the family compared an unclear name with the paper, if they did. */
  checkedAt: number | null;
}

export interface CardNote {
  key: string;
  at: number;
  speaker: Speaker;
  forWhom: string;
  text: string;
}

export interface CardVisit {
  id: string;
  at: number;
  speaker: Speaker;
  forWhom: string;
  problem: string | null;
  medicines: Array<{ label: string; stillTaking: boolean }>;
  nextStep: string | null;
}

export interface DoctorCard {
  takingNow: CardMedicine[];
  patientSays: CardNote[];
  visits: CardVisit[];
}

/** Visits shown before "Show all", to keep the card to about one screen. */
export const CARD_VISIT_LIMIT = 5;

export function buildDoctorCard(visits: readonly Visit[], now: number): DoctorCard {
  const today = startOfDay(now);
  const newestFirst = [...visits].sort((a, b) => b.createdAt - a.createdAt);

  const takingNow = activeMedicines(visits, today).map(({ visit, medicine }): CardMedicine => {
    const startedAt = visit.createdAt;
    const day = medicine.days === null ? null : Math.round((today - startOfDay(startedAt)) / DAY_MS) + 1;
    return {
      key: `${visit.id}:${medicine.id}`,
      name: medicine.name,
      strength: medicine.strength,
      dose: medicine.dose ?? null,
      timing: sortTimings(medicine.timing),
      food: medicine.food,
      day,
      days: medicine.days,
      startedAt,
      speaker: visit.plan.speaker,
      forWhom: visit.plan.forWhom,
      nameStatus: medicine.nameStatus,
      salt: medicine.salt ?? null,
      checkedAt: medicine.checkedAt ?? null,
    };
  });

  // What the patient (or family) reported themselves, never what a doctor said.
  const patientSays = newestFirst
    .filter((v) => !isDoctorSaid(v.plan.speaker) && v.plan.problem)
    .map((v): CardNote => ({
      key: v.id,
      at: v.createdAt,
      speaker: v.plan.speaker,
      forWhom: v.plan.forWhom,
      text: v.plan.problem as string,
    }));

  const current = new Set(takingNow.map((m) => m.key));
  const cardVisits = newestFirst.map(
    (v): CardVisit => ({
      id: v.id,
      at: v.createdAt,
      speaker: v.plan.speaker,
      forWhom: v.plan.forWhom,
      problem: v.plan.problem,
      medicines: v.plan.medicines.map((m) => ({
        label: m.strength ? `${m.name} ${m.strength}` : m.name,
        stillTaking: current.has(`${v.id}:${m.id}`),
      })),
      nextStep: v.plan.nextStep,
    }),
  );

  return {
    takingNow,
    patientSays,
    visits: cardVisits,
  };
}
