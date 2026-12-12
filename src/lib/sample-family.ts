import type { LanguageCode } from "./languages";
import type { Person } from "./people";
import { sampleEarlierVisit, sampleHistory, sampleSavedVisit } from "./sample";
import type { Visit } from "./types";

/**
 * A made-up family for trying the app without typing anything. Fixed ids make
 * seeding safe to repeat. Lakshmi holds the phone; the sample consultation is
 * hers, already saved once, so her first screen shows a next dose, and two
 * older visits give her doctor card a history. Her
 * father-in-law Ramesh has one earlier visit of his own.
 */

export const SAMPLE_OWNER_ID = "sample-person-sunita";
export const SAMPLE_ELDER_ID = "sample-person-ramesh";
export const SAMPLE_CHILD_ID = "sample-person-aarav";

export function sampleFamily(language: LanguageCode, now: number): { people: Person[]; visits: Visit[] } {
  const year = new Date(now).getFullYear();
  const people: Person[] = [
    { id: SAMPLE_OWNER_ID, name: "Lakshmi Sharma", relation: "self", language, birthYear: year - 58, sex: "F", createdAt: now, sample: true },
    { id: SAMPLE_ELDER_ID, name: "Ramesh Sharma", relation: "inlaw", language, birthYear: year - 82, sex: "M", createdAt: now + 1, sample: true },
    { id: SAMPLE_CHILD_ID, name: "Aarav", relation: "grandchild", language, birthYear: year - 9, sex: "M", createdAt: now + 2, sample: true },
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
