import type { Person } from "@/lib/people";
import { bloodRelation } from "@/lib/relations";
import type { Background, FamilyRelation } from "./schema";

/**
 * Family history that is already on this phone: when the patient's blood
 * relatives have their own health history here, their long-term illnesses
 * are part of the patient's family history. Worked out each time it is shown
 * (never stored), so it follows any change to the relative's history, and
 * goes when the relative is removed.
 */
export interface KinLine {
  key: string;
  relativeId: string;
  /** The relative's first name, as on the phone. */
  relativeName: string;
  relation: FamilyRelation;
  /** The lexicon code when the illness is from the word list; only those flow. */
  code: string;
  labelEn: string;
}

const first = (name: string) => name.trim().split(/\s+/)[0] ?? name;

/** Illnesses that matter in a family history; other conditions (acidity, migraine, TB…) stay private to the person. */
export const KIN_CODES = new Set(["diabetes", "hypertension", "heart", "stroke", "cancer", "kidney", "thyroid", "asthma", "cholesterol", "epilepsy"]);

export function kinHistory(
  patient: Person,
  people: readonly Person[],
  backgrounds: readonly Background[],
  holderSex: Person["sex"],
): KinLine[] {
  const lines: KinLine[] = [];
  for (const relative of people) {
    if (relative.id === patient.id) continue;
    const relation = bloodRelation(patient, relative, holderSex);
    if (!relation) continue;
    const bg = backgrounds.find((b) => b.personId === relative.id);
    for (const item of bg?.items ?? []) {
      // Only what the relative (or their family) said for sure, and only illnesses from the word list:
      // a doubtful or AI-named line should not travel to someone else's card.
      if (item.topic !== "conditions" || item.unsure || !item.code || !KIN_CODES.has(item.code)) continue;
      if (lines.some((l) => l.relativeId === relative.id && l.code === item.code)) continue;
      lines.push({ key: `kin:${relative.id}:${item.code}`, relativeId: relative.id, relativeName: first(relative.name), relation, code: item.code, labelEn: item.labelEn });
    }
  }
  return lines;
}

/** Kin lines not already said in the patient's own family history (same illness and relation). */
export function newKin(lines: readonly KinLine[], bg: Background | null): KinLine[] {
  const said = (bg?.items ?? []).filter((i) => i.topic === "family");
  return lines.filter((l) => !said.some((i) => i.topic === "family" && i.code === l.code && i.relations.includes(l.relation)));
}
