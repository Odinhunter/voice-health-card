import { describe, expect, it } from "vitest";
import { ageFrom, birthYearFromAge, initialOf, makePerson, PersonInputSchema, personAge, personTone, sortPeople, type Person } from "@/lib/people";
import { sampleFamily, SAMPLE_ELDER_ID, SAMPLE_OWNER_ID } from "@/lib/sample-family";

const now = new Date(2026, 10, 29, 12, 0, 0).getTime();

describe("PersonInputSchema", () => {
  it("needs only a name and rejects bad details", () => {
    const ok = { name: " Sunita ", relation: "self", language: "hi-IN", age: null, sex: null };
    expect(PersonInputSchema.safeParse(ok).data?.name).toBe("Sunita");
    expect(PersonInputSchema.safeParse({ ...ok, name: "  " }).success).toBe(false);
    expect(PersonInputSchema.safeParse({ ...ok, name: "A".repeat(61) }).success).toBe(false);
    expect(PersonInputSchema.safeParse({ ...ok, age: 121 }).success).toBe(false);
    expect(PersonInputSchema.safeParse({ ...ok, age: 4.5 }).success).toBe(false);
    expect(PersonInputSchema.safeParse({ ...ok, relation: "boss" }).success).toBe(false);
    expect(PersonInputSchema.safeParse({ ...ok, language: "fr-FR" }).success).toBe(false);
  });
});

describe("age and birth year", () => {
  it("stores the birth year so the age stays right next year", () => {
    expect(birthYearFromAge(58, now)).toBe(1968);
    expect(ageFrom(1968, now)).toBe(58);
    expect(ageFrom(1968, new Date(2027, 5, 1).getTime())).toBe(59);
    expect(birthYearFromAge(null, now)).toBeNull();
    expect(ageFrom(null, now)).toBeNull();
    expect(ageFrom(1800, now)).toBeNull();
  });
});

describe("people helpers", () => {
  const person = (id: string, relation: Person["relation"], createdAt: number): Person => ({
    id,
    name: id,
    relation,
    language: "en-IN",
    birthYear: null,
    sex: null,
    createdAt,
    sample: false,
  });

  it("puts the phone holder first, then everyone in the order they were added", () => {
    const sorted = sortPeople([person("b", "mother", 2), person("me", "self", 9), person("a", "son", 1)]);
    expect(sorted.map((p) => p.id)).toEqual(["me", "a", "b"]);
  });

  it("gives each person a fixed colour", () => {
    const people = [person("me", "self", 0), person("a", "son", 1), person("b", "mother", 2)];
    expect(personTone(people, "me")).toBe(0);
    expect(personTone(people, "b")).toBe(2);
    expect(personTone(people, "missing")).toBe(0);
  });

  it("builds a valid person from form input", () => {
    const p = makePerson({ name: "Kamala", relation: "mother", language: "ta-IN", age: 70, sex: "F" }, now, "id-1");
    expect(p).toMatchObject({ id: "id-1", name: "Kamala", birthYear: 1956, sample: false });
  });

  it("takes the first letter of any script", () => {
    expect(initialOf("सुनीता")).toBe("स");
    expect(initialOf("  aarav")).toBe("A");
    expect(initialOf("")).toBe("?");
  });
});

describe("sample family", () => {
  it("is the same every time, with three visits for Lakshmi and one for Ramesh", () => {
    const a = sampleFamily("hi-IN", now);
    const b = sampleFamily("hi-IN", now + 1000);
    expect(a.people.map((p) => p.id)).toEqual(b.people.map((p) => p.id));
    expect(a.people[0]).toMatchObject({ id: SAMPLE_OWNER_ID, relation: "self", language: "hi-IN", sample: true });
    expect(a.visits.map((v) => v.personId)).toEqual([SAMPLE_OWNER_ID, SAMPLE_OWNER_ID, SAMPLE_OWNER_ID, SAMPLE_ELDER_ID]);
  });
  it("has a birthday for everyone, so ages are exact", () => {
    const { people } = sampleFamily("en-IN", now);
    expect(people.map((p) => p.name)).toEqual(["Lakshmi Sharma", "Ramesh Sharma", "Rohan Sharma", "Aarav"]);
    expect(people.map((p) => personAge(p, now))).toEqual([58, 82, 34, 9]);
    for (const p of people) expect(p.birthDate).toMatch(/^\d{4}-\d{2}-\d{2}$/);
  });
});
