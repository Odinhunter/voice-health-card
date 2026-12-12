import type { LanguageCode } from "./languages";
import type { Person } from "./people";
import { sampleEarlierVisit, sampleHistory, sampleSavedVisit } from "./sample";
import type { Visit } from "./types";

/**
 * A made-up family for trying the app without typing anything. Fixed ids make
 * seeding safe to repeat. Lakshmi holds the phone; the sample consultation is
 * hers, already saved once, so her first screen shows a next dose, and two
 * older visits give her doctor card a history. Her father-in-law Ramesh has
 * one earlier visit of his own. Lakshmi, Ramesh and her grandson Aarav have a
 * filled-in health history (sample-background.ts); her son Rohan is left
 * blank, for trying the interview and papers live.
 */

export const SAMPLE_OWNER_ID = "sample-person-sunita";
export const SAMPLE_ELDER_ID = "sample-person-ramesh";
export const SAMPLE_CHILD_ID = "sample-person-aarav";
export const SAMPLE_SON_ID = "sample-person-rohan";

/** A birthday `age` years ago, on a fixed month and day, so ages stay right as years pass. */
function born(now: number, age: number, monthDay: string): { birthYear: number; birthDate: string } {
  const today = new Date(now);
  const md = `${String(today.getMonth() + 1).padStart(2, "0")}-${String(today.getDate()).padStart(2, "0")}`;
  // Birthday not yet come this year: born one year earlier, so the age is still `age`.
  const year = today.getFullYear() - age - (md < monthDay ? 1 : 0);
  return { birthYear: year, birthDate: `${year}-${monthDay}` };
}

export function sampleFamily(language: LanguageCode, now: number): { people: Person[]; visits: Visit[] } {
  const people: Person[] = [
    { id: SAMPLE_OWNER_ID, name: "Lakshmi Sharma", relation: "self", language, ...born(now, 58, "03-14"), sex: "F", createdAt: now, sample: true },
    { id: SAMPLE_ELDER_ID, name: "Ramesh Sharma", relation: "inlaw", language, ...born(now, 82, "07-02"), sex: "M", createdAt: now + 1, sample: true },
    { id: SAMPLE_SON_ID, name: "Rohan Sharma", relation: "son", language, ...born(now, 34, "11-23"), sex: "M", createdAt: now + 2, sample: true },
    { id: SAMPLE_CHILD_ID, name: "Aarav", relation: "grandchild", language, ...born(now, 9, "05-30"), sex: "M", createdAt: now + 3, sample: true },
  ];
  return {
    people,
    visits: [
      sampleSavedVisit(now, SAMPLE_OWNER_ID, language),
      ...sampleHistory(now, SAMPLE_OWNER_ID, language),
      sampleEarlierVisit(now, SAMPLE_ELDER_ID, language),
    ],
  };
}

export function isSampleId(id: string): boolean {
  return id.startsWith("sample-");
}
