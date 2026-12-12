import { TOPICS, itemsFor, type Background, type BackgroundItem, type Since, type Source, type Topic, type TopicState } from "./schema";
import { newKin, type KinLine } from "./kin";

/**
 * The health history as the Doctor card shows it: English, in the order of the
 * International Patient Summary (allergies first, then illnesses, medicines,
 * operations, family, habits), each line saying who said it. Pure, so it is
 * unit tested.
 */

export interface CardLine {
  key: string;
  text: string;
  detail: string | null;
  source: string;
  unsure: boolean;
}

export interface CardHistory {
  /** One line for the card's header: "Allergies: Sulfa drugs (rash)", "No known allergies" or "Allergies: not asked". */
  allergies: { state: "listed" | "none" | "unknown" | "declined" | "notAsked"; text: string };
  sections: Array<{ topic: Topic; title: string; lines: CardLine[]; empty: string | null }>;
  /** Topics never asked, for "Not asked yet: family, habits". */
  gaps: Topic[];
  /** Medicines from the history left out because they are already under "Taking now". */
  dedupedMedicines: number;
}

const TITLES: Record<Topic, string> = {
  allergies: "Reactions to medicine or food",
  conditions: "Long-term illnesses",
  medicines: "Regular medicines (patient's list)",
  procedures: "Operations and hospital stays",
  family: "Family history",
  habits: "Habits",
};
export const GAP_WORD: Record<Topic, string> = {
  conditions: "illnesses",
  medicines: "regular medicines",
  allergies: "reactions",
  procedures: "operations",
  family: "family",
  habits: "habits",
};
const STATUS_WORD: Record<Exclude<TopicState["status"], "answered">, string> = {
  none: "None",
  unknown: "Not known",
  declined: "Preferred not to say",
  skipped: "Skipped",
};
const RELATION_WORD = { mother: "mother", father: "father", sibling: "brother or sister", grandparent: "grandparent", child: "child", other: "relative" } as const;
const REACTION_WORD = { rash: "rash", swelling: "swelling", breathing: "breathing trouble", vomiting: "vomiting", other: "reaction" } as const;
const TREATMENT_WORD = { tablets: "tablets", insulin: "insulin", inhaler: "inhaler", none: "no treatment" } as const;
const HABIT_WORD = { yes: "yes", past: "in the past", no: "no", declined: "preferred not to say" } as const;
const PREGNANCY_WORD = { pregnant: "pregnant", breastfeeding: "breastfeeding", no: "not pregnant", declined: "preferred not to say" } as const;

/** Who an answerer is to the patient ("mother"), when known; see holderRole in src/lib/relations.ts. */
export type RoleOf = (answerer: string) => string | null;

export function sourceText(source: Source | undefined, roleOf?: RoleOf): string {
  if (!source) return "";
  if (source.via === "paper") return "from a paper";
  if (source.by !== "family") return "patient says";
  if (!source.answerer) return "family said";
  const role = roleOf?.(source.answerer);
  // "family said (Lakshmi, mother)": how close the person answering is matters to the doctor.
  return `family said (${source.answerer}${role ? `, ${role}` : ""})`;
}

/** "since 2012", "since about 2016", "since childhood", or the words when no year could be worked out. */
export function sinceText(since: Since | null, word: "since" | "in" = "since"): string | null {
  if (!since) return null;
  if (since.childhood) return word === "since" ? "since childhood" : "in childhood";
  if (since.year !== null) return `${word} ${since.approx ? "about " : ""}${since.year}`;
  return since.words ? `"${since.words}" (said, not clear)` : null;
}

const join = (parts: Array<string | null | false | undefined>) => parts.filter(Boolean).join(" · ") || null;

function line(item: BackgroundItem, roleOf?: RoleOf): CardLine {
  const base = { key: item.id, source: sourceText(item.source, roleOf), unsure: item.unsure };
  switch (item.topic) {
    case "conditions":
      return { ...base, text: item.labelEn, detail: join([sinceText(item.since), item.treatment.map((t) => TREATMENT_WORD[t]).join(" and ")]) };
    case "medicines":
      return { ...base, text: item.labelEn, detail: join([item.salt && item.salt.toLowerCase() !== item.labelEn.toLowerCase() ? item.salt : null, item.forWhat ? `for ${item.forWhat}` : null]) };
    case "allergies":
      return { ...base, text: item.labelEn, detail: join([item.reaction.map((r) => REACTION_WORD[r]).join(", "), item.category === "food" ? "food" : null]) };
    case "procedures":
      return { ...base, text: item.kind === "stay" && !/hospital/i.test(item.labelEn) ? `Hospital stay: ${item.labelEn}` : item.labelEn, detail: sinceText(item.when, "in") };
    case "family":
      return { ...base, text: item.labelEn, detail: item.relations.length ? item.relations.map((r) => RELATION_WORD[r]).join(", ") : "relative not said" };
  }
}

const normName = (s: string) => s.toLowerCase().replace(/[^a-z0-9]/g, "");

/**
 * Builds the history part of the card. `takingNow` is what the visits say is
 * being taken now (names and salts): a history medicine that matches one of
 * them by name or salt is left out, so nothing is listed twice.
 */
export function cardHistory(
  bg: Background | null,
  takingNow: ReadonlyArray<{ name: string; salt?: string | null }>,
  roleOf?: RoleOf,
  /** Family history already on this phone, from blood relatives' own records (kinHistory). */
  kin: readonly KinLine[] = [],
): CardHistory {
  const topics = bg?.topics ?? {};
  const allergyItems = itemsFor(bg, "allergies");
  const allergyStatus = topics.allergies?.status;
  const allergies: CardHistory["allergies"] =
    allergyItems.length > 0
      ? {
          state: "listed",
          text: `Allergies: ${allergyItems
            .map((a) => (a.reaction.length ? `${a.labelEn} (${a.reaction.map((r) => REACTION_WORD[r]).join(", ")})` : a.labelEn))
            .join("; ")}`,
        }
      : allergyStatus === "none"
        ? { state: "none", text: "No known allergies" }
        : allergyStatus === "unknown"
          ? { state: "unknown", text: "Allergies: not known" }
          : allergyStatus === "declined"
            ? { state: "declined", text: "Allergies: preferred not to say" }
            : { state: "notAsked", text: "Allergies: not asked" };

  const nowNames = new Set(takingNow.map((m) => normName(m.name)));
  const nowSalts = new Set(takingNow.flatMap((m) => (m.salt ? m.salt.split("+").map((s) => normName(s)) : [])));
  let dedupedMedicines = 0;

  const sections: CardHistory["sections"] = [];
  for (const topic of ["allergies", "conditions", "medicines", "procedures", "family"] as const) {
    const state = topics[topic];
    let items: BackgroundItem[] = itemsFor(bg, topic);
    if (topic === "medicines") {
      const before = items.length;
      items = items.filter((m) => {
        if (m.topic !== "medicines") return true;
        const nameHit = nowNames.has(normName(m.labelEn)) || [...nowNames].some((n) => n.length > 3 && normName(m.labelEn).startsWith(n));
        const saltHit = m.salt ? m.salt.split("+").some((s) => nowSalts.has(normName(s))) : false;
        return !nameHit && !saltHit;
      });
      dedupedMedicines = before - items.length;
    }
    // What a relative recorded themselves: says only what the phone was told, so a step or half relative cannot mislead.
    const kinLines: CardLine[] =
      topic === "family"
        ? newKin(kin, bg).map((k) => ({
            key: k.key,
            text: k.labelEn,
            detail: RELATION_WORD[k.relation],
            source: `${k.relativeName}'s own record on this phone, not asked of patient`,
            unsure: false,
          }))
        : [];
    if (!state && items.length === 0 && kinLines.length === 0) continue;
    const empty =
      items.length > 0 || kinLines.length > 0
        ? null
        : topic === "medicines" && dedupedMedicines > 0
          ? "Same as Taking now"
          : state && state.status !== "answered"
            ? STATUS_WORD[state.status]
            : "None";
    const lines = [...items.map((i) => line(i, roleOf)), ...kinLines];
    // A "No" to the family question next to lines from relatives' records means nothing else was said.
    const familyNote = topic === "family" && items.length === 0 && kinLines.length > 0 && state && state.status !== "answered" ? "No other family history said" : null;
    sections.push({ topic, title: TITLES[topic], lines, empty: familyNote ?? empty });
  }

  const quick = bg?.quick ?? {};
  const habitBits = join([
    quick.tobacco && `Tobacco: ${HABIT_WORD[quick.tobacco]}`,
    quick.alcohol && `Alcohol: ${HABIT_WORD[quick.alcohol]}`,
    quick.pregnancy && `Pregnancy: ${PREGNANCY_WORD[quick.pregnancy]}`,
    quick.bloodGroup && (quick.bloodGroup === "unknown" ? "Blood group not known" : `Blood group ${quick.bloodGroup} (as said, not tested here)`),
  ]);
  if (habitBits || topics.habits) {
    const s = topics.habits;
    sections.push({
      topic: "habits",
      title: TITLES.habits,
      lines: habitBits ? [{ key: "habits", text: habitBits, detail: null, source: sourceText(s?.source, roleOf), unsure: false }] : [],
      empty: habitBits ? null : s && s.status !== "answered" ? STATUS_WORD[s.status] : "None",
    });
  }

  const gaps = bg ? TOPICS.filter((t) => !topics[t]) : [];
  return { allergies, sections, gaps, dedupedMedicines };
}
