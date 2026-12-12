import type { StringKey } from "@/i18n";
import type { FamilyRelation } from "./background/schema";
import { personAge, type Person, type Relation, type Sex } from "./people";

/**
 * What one answer tells us about another, so nobody is asked twice and
 * nothing on screen contradicts what was said: "Mother" means female, a
 * brother is a male sibling, and the phone holder answering for their son is
 * his mother or father.
 */

/** The sex a relation already says (mother, father, son, daughter); null when it does not. */
export function impliedSex(relation: Relation): Exclude<Sex, "other"> | null {
  if (relation === "mother" || relation === "daughter") return "F";
  if (relation === "father" || relation === "son") return "M";
  return null;
}

const COUNTERPART: Partial<Record<Relation, Relation>> = { mother: "father", father: "mother", son: "daughter", daughter: "son" };

/** After the sex is chosen: "Mother" with Male becomes "Father". "Other" changes nothing. */
export function relationForSex(relation: Relation, sex: Sex): Relation {
  const implied = impliedSex(relation);
  if (!implied || sex === "other" || sex === implied) return relation;
  return COUNTERPART[relation] ?? relation;
}

const GENDERED: Partial<Record<Relation, true>> = { spouse: true, sibling: true, grandparent: true, grandchild: true };

/** The word for the relation once the sex is known: "Brother or sister" with Male is "Brother". */
export function relationKey(relation: Relation, sex: Sex | null): StringKey {
  if (GENDERED[relation] && (sex === "M" || sex === "F")) return `relation.${relation}.${sex}` as StringKey;
  return `relation.${relation}` as StringKey;
}

/**
 * Who the phone holder is to this person, in English for the Doctor card:
 * Lakshmi answering for her son Rohan is his "mother". Null when the relation
 * does not say (in-law, other) or for the phone holder themselves.
 */
export function holderRole(person: Pick<Person, "relation">, holderSex: Sex | null): string | null {
  const by = (m: string, f: string, either: string) => (holderSex === "M" ? m : holderSex === "F" ? f : either);
  switch (person.relation) {
    case "mother":
    case "father":
      return by("son", "daughter", "child");
    case "son":
    case "daughter":
      return by("father", "mother", "parent");
    case "spouse":
      return by("husband", "wife", "spouse");
    case "sibling":
      return by("brother", "sister", "sibling");
    case "grandparent":
      return by("grandson", "granddaughter", "grandchild");
    case "grandchild":
      return by("grandfather", "grandmother", "grandparent");
    default:
      return null;
  }
}

/** Least age gap, in years, that a relation implies (older: they are older than the phone holder). */
const GAP: Partial<Record<Relation, { older: boolean; years: number }>> = {
  mother: { older: true, years: 12 },
  father: { older: true, years: 12 },
  grandparent: { older: true, years: 25 },
  son: { older: false, years: 12 },
  daughter: { older: false, years: 12 },
  grandchild: { older: false, years: 25 },
};

/**
 * A birthday that does not fit the relation (a mother younger than you, a son
 * older than you): worth a second look, never a block, since a typo in the
 * year is the usual cause. Returns both ages to show, or null when it fits.
 */
export function birthdayDoubt(
  relation: Relation,
  birthDate: string,
  holder: Pick<Person, "birthDate" | "birthYear"> | null,
  now: number,
): { age: number; holderAge: number } | null {
  const gap = GAP[relation];
  if (!gap || !holder || !/^\d{4}-\d{2}-\d{2}$/.test(birthDate)) return null;
  const age = personAge({ birthDate, birthYear: Number(birthDate.slice(0, 4)) }, now);
  const holderAge = personAge(holder, now);
  if (age === null || holderAge === null) return null;
  const diff = gap.older ? age - holderAge : holderAge - age;
  return diff < gap.years ? { age, holderAge } : null;
}

/**
 * How a relative is related by blood to the patient, worked out only through
 * the phone holder (everyone's relation is to them), and only when it is
 * certain: the holder's mother is their son's grandparent, two of the
 * holder's children are siblings. Spouses, in-laws and "other" are never
 * blood; anything that could be either side of the family (the holder's
 * grandparent to their son), or that runs through the holder's brother or
 * sister (who may be a half-sibling), is left out. `holderSex` names the holder as
 * "mother" or "father" to their own children.
 */
export function bloodRelation(
  patient: Pick<Person, "relation">,
  relative: Pick<Person, "relation">,
  holderSex: Sex | null,
): FamilyRelation | null {
  const p = patient.relation;
  const r = relative.relation;
  if (p === "self") {
    if (r === "mother" || r === "father") return r;
    if (r === "sibling") return "sibling";
    if (r === "grandparent") return "grandparent";
    if (r === "son" || r === "daughter") return "child";
    return null;
  }
  if (r === "self") {
    if (p === "mother" || p === "father") return "child";
    if (p === "son" || p === "daughter") return holderSex === "F" ? "mother" : holderSex === "M" ? "father" : null;
    if (p === "sibling") return "sibling";
    if (p === "grandchild") return "grandparent";
    return null;
  }
  const child = (x: Relation) => x === "son" || x === "daughter";
  const parent = (x: Relation) => x === "mother" || x === "father";
  if (child(p) && child(r)) return "sibling";
  if (child(p) && parent(r)) return "grandparent";
  return null;
}
