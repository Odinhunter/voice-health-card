import { describe, expect, it } from "vitest";
import { cardHistory } from "@/lib/background/card";
import { sampleBackgrounds } from "@/lib/sample-background";
import { kinHistory, newKin } from "@/lib/background/kin";
import { sampleFamily } from "@/lib/sample-family";
import { birthdayDoubt, bloodRelation, holderRole, impliedSex, relationForSex, relationKey } from "@/lib/relations";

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


describe("family history already on the phone", () => {
  it("works out blood relatives only through the phone holder, and only when certain", () => {
    expect(bloodRelation({ relation: "son" }, { relation: "self" }, "F")).toBe("mother");
    expect(bloodRelation({ relation: "self" }, { relation: "daughter" }, "F")).toBe("child");
    expect(bloodRelation({ relation: "son" }, { relation: "daughter" }, "F")).toBe("sibling");
    expect(bloodRelation({ relation: "son" }, { relation: "mother" }, "F")).toBe("grandparent");
    expect(bloodRelation({ relation: "grandchild" }, { relation: "self" }, "F")).toBe("grandparent");
    // Never blood, or could be either side of the family, or through a possible half-sibling.
    expect(bloodRelation({ relation: "son" }, { relation: "spouse" }, "F")).toBeNull();
    expect(bloodRelation({ relation: "son" }, { relation: "inlaw" }, "F")).toBeNull();
    expect(bloodRelation({ relation: "son" }, { relation: "grandparent" }, "F")).toBeNull();
    expect(bloodRelation({ relation: "sibling" }, { relation: "mother" }, "F")).toBeNull();
    // The holder's sex is not known: their child's parent cannot be named.
    expect(bloodRelation({ relation: "son" }, { relation: "self" }, null)).toBeNull();
  });

  it("Rohan's family history includes his mother Lakshmi's diabetes and BP; Ramesh (in-law) adds nothing", () => {
    const people = sampleFamily("en-IN", NOW).people;
    const rohan = people.find((p) => p.id === "sample-person-rohan")!;
    const lines = kinHistory(rohan, people, sampleBackgrounds(NOW), "F");
    expect(lines.map((l) => [l.relation, l.relativeName, l.code])).toEqual([
      ["mother", "Lakshmi", "diabetes"],
      ["mother", "Lakshmi", "hypertension"],
    ]);
  });

  it("what the family already said is not listed twice", () => {
    const people = sampleFamily("en-IN", NOW).people;
    const aarav = people.find((p) => p.id === "sample-person-aarav")!;
    const bgs = sampleBackgrounds(NOW);
    const lines = kinHistory(aarav, people, bgs, "F");
    // Aarav's own history already says "grandparent: diabetes".
    expect(newKin(lines, bgs.find((b) => b.personId === "sample-person-aarav")!).map((l) => l.code)).toEqual(["hypertension"]);
  });

  it("puts relatives' illnesses on the card, saying where they came from", () => {
    const people = sampleFamily("en-IN", NOW).people;
    const rohan = people.find((p) => p.id === "sample-person-rohan")!;
    const kin = kinHistory(rohan, people, sampleBackgrounds(NOW), "F");
    const family = cardHistory(null, [], undefined, kin).sections.find((s) => s.topic === "family")!;
    expect(family.lines.map((l) => [l.text, l.detail, l.source])).toEqual([
      ["Diabetes", "mother", "Lakshmi's own record on this phone, not asked of patient"],
      ["High blood pressure", "mother", "Lakshmi's own record on this phone, not asked of patient"],
    ]);
  });
});
