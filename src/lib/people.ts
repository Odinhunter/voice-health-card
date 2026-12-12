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
  /** The full birthday (YYYY-MM-DD), asked of the phone holder; others give an age. */
  birthDate: z.string().regex(/^\d{4}-\d{2}-\d{2}$/).nullable().optional(),
  sex: z.enum(SEXES).nullable(),
  createdAt: z.number(),
  sample: z.boolean(),
});
export type Person = z.infer<typeof PersonSchema>;

/**
 * What onboarding and the person form collect. The phone holder gives name,
 * birthday and sex (the form requires them); for others only the name is
 * required, and an age is enough, since many families don't know a parent's birthday.
 */
export const PersonInputSchema = z.object({
  name: z.string().trim().min(1).max(60),
  relation: z.enum(RELATIONS),
  language: z.enum(LANGUAGE_CODES),
  age: z.number().int().min(0).max(MAX_AGE).nullable(),
  birthDate: z.string().regex(/^\d{4}-\d{2}-\d{2}$/).nullable().optional(),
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

/** A birthday the form can accept: a real date, not in the future, at most MAX_AGE years ago. */
export function validBirthDate(value: string, now: number): boolean {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
  const [y, m, d] = value.split("-").map(Number);
  const date = new Date(Date.UTC(y, m - 1, d));
  if (date.getUTCFullYear() !== y || date.getUTCMonth() !== m - 1 || date.getUTCDate() !== d) return false;
  const age = ageOnDate(value, now);
  return age !== null && age >= 0 && age <= MAX_AGE;
}

/** Whole years from a birthday to `now`, counting whether the birthday has come this year. */
function ageOnDate(birthDate: string, now: number): number | null {
  const [y, m, d] = birthDate.split("-").map(Number);
  if (!y || !m || !d) return null;
  const today = new Date(now);
  let age = today.getFullYear() - y;
  if (today.getMonth() + 1 < m || (today.getMonth() + 1 === m && today.getDate() < d)) age -= 1;
  return age;
}

/** A person's age: exact from the birthday when there is one, else from the birth year. */
export function personAge(person: Pick<Person, "birthYear" | "birthDate">, now: number): number | null {
  if (person.birthDate) {
    const age = ageOnDate(person.birthDate, now);
    if (age !== null && age >= 0 && age <= MAX_AGE) return age;
  }
  return ageFrom(person.birthYear, now);
}

export function makePerson(input: PersonInput, now: number, id: string = crypto.randomUUID()): Person {
  return PersonSchema.parse({
    id,
    name: input.name.trim(),
    relation: input.relation,
    language: input.language,
    birthYear: input.birthDate ? Number(input.birthDate.slice(0, 4)) : birthYearFromAge(input.age, now),
    birthDate: input.birthDate ?? null,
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
