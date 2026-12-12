import { describe, expect, it } from "vitest";
import { cardHistory } from "@/lib/background/card";
import { sampleBackgrounds } from "@/lib/sample-background";
import { birthdayDoubt, holderRole, impliedSex, relationForSex, relationKey } from "@/lib/relations";

const NOW = Date.UTC(2026, 11, 12);

describe("what one answer says about another", () => {
  it("mother, father, son and daughter already say the sex", () => {
    expect(impliedSex("mother")).toBe("F");
    expect(impliedSex("son")).toBe("M");
    expect(impliedSex("sibling")).toBeNull();
  });

  it("choosing a sex that contradicts the relation flips it to the counterpart", () => {
    expect(relationForSex("mother", "M")).toBe("father");
    expect(relationForSex("son", "F")).toBe("daughter");
    expect(relationForSex("mother", "F")).toBe("mother");
    expect(relationForSex("mother", "other")).toBe("mother");
    expect(relationForSex("sibling", "M")).toBe("sibling");
  });

  it("names a sibling, spouse, grandparent or grandchild by their sex", () => {
    expect(relationKey("sibling", "M")).toBe("relation.sibling.M");
    expect(relationKey("spouse", "F")).toBe("relation.spouse.F");
    expect(relationKey("sibling", "other")).toBe("relation.sibling");
    expect(relationKey("sibling", null)).toBe("relation.sibling");
    expect(relationKey("mother", "F")).toBe("relation.mother");
  });

  it("works out who the phone holder is to the patient", () => {
    expect(holderRole({ relation: "son" }, "F")).toBe("mother");
    expect(holderRole({ relation: "grandchild" }, "F")).toBe("grandmother");
    expect(holderRole({ relation: "mother" }, "M")).toBe("son");
    expect(holderRole({ relation: "spouse" }, null)).toBe("spouse");
    expect(holderRole({ relation: "inlaw" }, "F")).toBeNull();
  });

  it("doubts a birthday that does not fit the relation, and only then", () => {
    const holder = { birthDate: "1968-03-14", birthYear: 1968 };
    expect(birthdayDoubt("mother", "1990-01-01", holder, NOW)).toEqual({ age: 36, holderAge: 58 });
    expect(birthdayDoubt("son", "1960-01-01", holder, NOW)).toEqual({ age: 66, holderAge: 58 });
    expect(birthdayDoubt("mother", "1945-01-01", holder, NOW)).toBeNull();
    expect(birthdayDoubt("son", "1992-11-23", holder, NOW)).toBeNull();
    expect(birthdayDoubt("sibling", "1990-01-01", holder, NOW)).toBeNull();
    expect(birthdayDoubt("mother", "1990-01-01", null, NOW)).toBeNull();
  });

  it("the doctor card says who answered for a grandchild", () => {
    const aarav = sampleBackgrounds(NOW).find((b) => b.personId === "sample-person-aarav")!;
    const text = JSON.stringify(cardHistory(aarav, [], (a) => (a.startsWith("Lakshmi") ? "grandmother" : null)));
    expect(text).toContain("family said (Lakshmi Sharma, grandmother)");
  });
});
