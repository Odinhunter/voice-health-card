import { describe, expect, it } from "vitest";
import { makePerson, personAge, validBirthDate } from "@/lib/people";

const now = new Date(2026, 11, 12, 10).getTime(); // 12 Dec 2026

describe("birthday", () => {
  it("counts whether this year's birthday has come", () => {
    expect(personAge({ birthYear: 1990, birthDate: "1990-12-12" }, now)).toBe(36);
    expect(personAge({ birthYear: 1990, birthDate: "1990-12-13" }, now)).toBe(35);
    expect(personAge({ birthYear: 1990, birthDate: null }, now)).toBe(36);
  });

  it("accepts only real, past dates within 120 years", () => {
    expect(validBirthDate("1990-02-28", now)).toBe(true);
    expect(validBirthDate("1990-02-30", now)).toBe(false);
    expect(validBirthDate("2027-01-01", now)).toBe(false);
    expect(validBirthDate("1850-01-01", now)).toBe(false);
    expect(validBirthDate("", now)).toBe(false);
  });

  it("stores the birthday and its year", () => {
    const p = makePerson({ name: "Asha", relation: "self", language: "en-IN", age: null, birthDate: "1990-07-01", sex: "F" }, now);
    expect(p.birthDate).toBe("1990-07-01");
    expect(p.birthYear).toBe(1990);
  });
});
