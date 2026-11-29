import { z } from "zod";
import { LANGUAGE_CODES, type LanguageCode } from "./languages";

/**
 * The family on this phone. The phone holder is "self"; everyone else is
 * added in onboarding or later. Kept only on this device.
 */

export const RELATIONS = [
  "self",
  "mother",
  "father",
  "spouse",
  "son",
  "daughter",
  "grandparent",
  "grandchild",
  "sibling",
  "inlaw",
  "other",
] as const;
export type Relation = (typeof RELATIONS)[number];

export const SEXES = ["F", "M", "other"] as const;
export type Sex = (typeof SEXES)[number];

export const MAX_AGE = 120;

export const PersonSchema = z.object({
  id: z.string().min(1).max(64),
  name: z.string().trim().min(1).max(60),
  relation: z.enum(RELATIONS),
  language: z.enum(LANGUAGE_CODES),
  birthYear: z.number().int().min(1900).max(3000).nullable(),
  sex: z.enum(SEXES).nullable(),
  createdAt: z.number(),
  sample: z.boolean(),
});
export type Person = z.infer<typeof PersonSchema>;

/** What onboarding and the person form collect. Only the name is required. */
export const PersonInputSchema = z.object({
  name: z.string().trim().min(1).max(60),
  relation: z.enum(RELATIONS),
  language: z.enum(LANGUAGE_CODES),
  age: z.number().int().min(0).max(MAX_AGE).nullable(),
  sex: z.enum(SEXES).nullable(),
});
export type PersonInput = z.infer<typeof PersonInputSchema>;

/** Age is asked for, but the birth year is stored so the age stays right next year. */
export function birthYearFromAge(age: number | null, now: number): number | null {
  return age === null ? null : new Date(now).getFullYear() - age;
}

export function ageFrom(birthYear: number | null, now: number): number | null {
  if (birthYear === null) return null;
  const age = new Date(now).getFullYear() - birthYear;
  return age >= 0 && age <= MAX_AGE ? age : null;
}

export function makePerson(input: PersonInput, now: number, id: string = crypto.randomUUID()): Person {
  return PersonSchema.parse({
    id,
    name: input.name.trim(),
    relation: input.relation,
    language: input.language,
    birthYear: birthYearFromAge(input.age, now),
    sex: input.sex,
    createdAt: now,
    sample: false,
  });
}

/** The phone holder first, then everyone else in the order they were added. */
export function sortPeople(people: readonly Person[]): Person[] {
  return [...people].sort((a, b) => {
    if (a.relation === "self" && b.relation !== "self") return -1;
    if (b.relation === "self" && a.relation !== "self") return 1;
    return a.createdAt - b.createdAt;
  });
}

/** Each person keeps one colour everywhere in the app, picked from the order they were added. */
export const PERSON_TONES = 4;
export function personTone(people: readonly Person[], id: string): number {
  const index = sortPeople(people).findIndex((p) => p.id === id);
  return index < 0 ? 0 : index % PERSON_TONES;
}

export function initialOf(name: string): string {
  return Array.from(name.trim())[0]?.toLocaleUpperCase() ?? "?";
}

export function languageOf(person: Person | null | undefined, fallback: LanguageCode): LanguageCode {
  return person?.language ?? fallback;
}
