import { saltsOf, type Candidate, type MatchResult } from "./medicine-match";
import type { Medicine } from "./plan";

/**
 * Applies a match from the medicine list to one medicine in a plan, and flags
 * medicines that look like the same thing twice. Pure: the matcher is passed in.
 *
 * A list match only changes how the name is spelled. It never adds a dose,
 * timing or duration, and it never marks a name as verified (that is kept for
 * a match with the prescription photo).
 */

export type Matcher = (name: string, categories: readonly string[]) => MatchResult;

const simple = (s: string) => s.toLowerCase().replace(/[^a-z0-9]/g, "");

export function resolveMedicine(m: Medicine, match: Matcher, categories: readonly string[]): Medicine {
  const heard = m.heardAs ?? m.name;
  const r = match(heard, categories);
  const base: Medicine = { ...m, candidates: undefined, salt: null, heardAs: null };
  if (r.status === "match") {
    return {
      ...base,
      name: r.entry.name,
      salt: r.entry.salt,
      heardAs: simple(heard) === simple(r.entry.name) ? null : heard,
    };
  }
  if (r.status === "ambiguous") {
    // Close to known medicines, but not sure which: keep what was heard and ask.
    return { ...base, name: heard, candidates: r.candidates, nameStatus: m.nameStatus === "verified" ? "verified" : "unclear" };
  }
  // Not in the list: keep it exactly as heard, and ask the family to check it.
  return { ...base, name: heard, nameStatus: m.nameStatus === "verified" ? "verified" : "unclear" };
}

/** The family tapped one of the suggested products. */
export function pickCandidate(m: Medicine, c: Candidate): Medicine {
  return {
    ...m,
    name: c.name,
    salt: c.salt,
    heardAs: m.heardAs ?? (simple(m.name) === simple(c.name) ? null : m.name),
    candidates: undefined,
    nameStatus: m.nameStatus === "verified" ? "verified" : "unverified",
  };
}

/** Marks pairs with the same name, or that share a salt (Montek LC and Montek FX both contain montelukast). */
export function flagSimilar(medicines: readonly Medicine[]): Medicine[] {
  // A flag from an earlier pass is cleared; rows with no pair get no field at all.
  const out: Medicine[] = medicines.map((m) => {
    const copy = { ...m };
    delete copy.similarTo;
    return copy;
  });
  for (let i = 0; i < out.length; i++) {
    for (let j = i + 1; j < out.length; j++) {
      const a = out[i];
      const b = out[j];
      const sameName = simple(a.name) === simple(b.name);
      const sa = saltsOf(a.salt);
      const shared = sa.length > 0 && saltsOf(b.salt).some((s) => sa.includes(s));
      if (sameName || shared) {
        a.similarTo ??= b.name;
        b.similarTo ??= a.name;
      }
    }
  }
  return out;
}
