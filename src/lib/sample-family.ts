import type { LanguageCode } from "./languages";
import type { Person } from "./people";
import { sampleEarlierVisit } from "./sample";
import type { Visit } from "./types";

/**
 * A made-up family for trying the app without typing anything. Fixed ids make
 * seeding safe to repeat. Sunita holds the phone; the sample consultation is
 * hers. Her father-in-law Ramesh has one earlier visit, so the history and the
 * doctor card show something from the first tap.
 */

export const SAMPLE_OWNER_ID = "sample-person-sunita";
export const SAMPLE_ELDER_ID = "sample-person-ramesh";
export const SAMPLE_CHILD_ID = "sample-person-aarav";

export function sampleFamily(language: LanguageCode, now: number): { people: Person[]; visits: Visit[] } {
  const year = new Date(now).getFullYear();
  const people: Person[] = [
    { id: SAMPLE_OWNER_ID, name: "Sunita Sharma", relation: "self", language, birthYear: year - 58, sex: "F", createdAt: now, sample: true },
    { id: SAMPLE_ELDER_ID, name: "Ramesh Sharma", relation: "inlaw", language: "hi-IN", birthYear: year - 82, sex: "M", createdAt: now + 1, sample: true },
    { id: SAMPLE_CHILD_ID, name: "Aarav", relation: "grandchild", language: "en-IN", birthYear: year - 9, sex: "M", createdAt: now + 2, sample: true },
  ];
  return { people, visits: [sampleEarlierVisit(now, SAMPLE_ELDER_ID)] };
}

export function isSampleId(id: string): boolean {
  return id.startsWith("sample-");
}
