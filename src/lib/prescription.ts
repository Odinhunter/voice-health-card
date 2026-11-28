import { isLatinName } from "./evidence";
import { closestName } from "./match";
import { normalizeStrength, parseStrength, type Medicine, type Plan, type Timing } from "./plan";

/**
 * Combines what was said with what is written on the prescription photo.
 * Speech recognition mangles medicine names, so the paper's spelling wins.
 *  - spoken name matches a photo name: use the photo's spelling (verified)
 *  - speech and photo disagree on strength or days: show the photo's version,
 *    tagged "please check"
 *  - spoken name not on the photo: keep it, tagged "please check"
 *  - on the photo but not spoken: add it from the paper (names not double-checked)
 */

export interface PhotoMedicine {
  name: string;
  strength: string | null;
  dose: string | null;
  frequency: string | null;
  duration: string | null;
}

const FORM = "(?:tab|tabs|tablet|cap|caps|capsule|syp|syrup|inj|injection)";

/**
 * Cleans a name read off the paper: drops the form ("Syp CALPOL", "Styplon tab")
 * and fixes all-capitals or all-lowercase writing. Mixed case is kept as written.
 */
export function tidyName(name: string): string {
  const trimmed = name
    .replace(/\s+/g, " ")
    .trim()
    .replace(new RegExp(`^${FORM}\\.?\\s+`, "i"), "")
    .replace(new RegExp(`\\s+${FORM}\\.?$`, "i"), "");
  if (trimmed === trimmed.toUpperCase()) {
    return trimmed.toLowerCase().replace(/(^|[\s-])([a-z])/g, (_, sep: string, ch: string) => sep + ch.toUpperCase());
  }
  if (trimmed === trimmed.toLowerCase()) return trimmed.charAt(0).toUpperCase() + trimmed.slice(1);
  return trimmed;
}

/** Reads a written frequency (TDS, 1-0-1, x3, HS...) into times of day. Unknown or "once a day" gives none. */
export function parseFrequency(text: string | null): Timing[] {
  if (!text) return [];
  const t = text.toUpperCase().replace(/\s+/g, " ");
  const pattern = t.match(/\b([01])\s*-\s*([01])\s*-\s*([01])\b/);
  if (pattern) {
    const out: Timing[] = [];
    if (pattern[1] === "1") out.push("morning");
    if (pattern[2] === "1") out.push("afternoon");
    if (pattern[3] === "1") out.push("night");
    return out;
  }
  if (/\b(QID|QDS|Q6H|4 ?TIMES)\b|X ?4\b/.test(t)) return ["morning", "afternoon", "evening", "night"];
  if (/\b(TDS|TID|Q8H|THRICE|3 ?TIMES)\b|X ?3\b/.test(t)) return ["morning", "afternoon", "night"];
  if (/\b(BD|BID|Q12H|TWICE|2 ?TIMES)\b|X ?2\b/.test(t)) return ["morning", "night"];
  if (/\b(HS|BEDTIME|NIGHT)\b/.test(t)) return ["night"];
  return [];
}

/** Reads a written duration (5d, 5 days, 1 week, 1 month, 3/7) into days. */
export function parseDuration(text: string | null): number | null {
  if (!text) return null;
  const t = text.toLowerCase();
  const n = (s: string | undefined) => (s ? Number(s) : 1);
  let m = t.match(/(\d+)?\s*(?:months?|mo)\b/);
  if (m) return n(m[1]) * 30;
  m = t.match(/(\d+)?\s*(?:weeks?|wk|w)\b/);
  if (m) return n(m[1]) * 7;
  m = t.match(/(\d+)\s*(?:days?|d)\b/);
  if (m) return Number(m[1]);
  m = t.match(/(\d+)\s*\/\s*7\b/); // medical shorthand: 5/7 = five days
  if (m) return Number(m[1]);
  return null;
}

function firstNumber(strength: string): number | null {
  const p = parseStrength(strength);
  if (p) return Number(p.amount);
  const m = strength.match(/\d+(?:\.\d+)?/);
  return m ? Number(m[0]) : null;
}

export function mergePhoto(plan: Plan, photo: readonly PhotoMedicine[], newId: () => string): Plan {
  const readable = photo
    .map((p) => ({ ...p, name: tidyName(p.name) }))
    .filter((p) => p.name && isLatinName(p.name));
  const used = new Set<number>();

  const medicines: Medicine[] = plan.medicines.map((m) => {
    const candidates = readable.map((p, i) => (used.has(i) ? "" : p.name));
    const index = closestName(m.name, candidates, 0.6);
    if (index < 0) return { ...m, nameStatus: "unclear" };
    used.add(index);
    const p = readable[index];
    let status: Medicine["nameStatus"] = "verified";

    let strength = m.strength;
    const photoStrength = p.strength ? normalizeStrength(p.strength) : null;
    if (photoStrength) {
      if (!strength) strength = photoStrength;
      else if (firstNumber(strength) !== firstNumber(photoStrength)) {
        strength = photoStrength;
        status = "unclear";
      }
    }

    let days = m.days;
    const photoDays = parseDuration(p.duration);
    if (photoDays !== null) {
      if (days === null) days = photoDays;
      else if (days !== photoDays) {
        days = photoDays;
        status = "unclear";
      }
    }

    return {
      ...m,
      name: p.name,
      strength,
      days,
      timing: m.timing.length > 0 ? m.timing : parseFrequency(p.frequency),
      dose: m.dose ?? (p.dose ? normalizeStrength(p.dose) : null),
      nameStatus: status,
    };
  });

  readable.forEach((p, i) => {
    if (used.has(i) || medicines.length >= 12) return;
    medicines.push({
      id: newId(),
      name: p.name,
      strength: p.strength ? normalizeStrength(p.strength) : null,
      dose: p.dose ? normalizeStrength(p.dose) : null,
      timing: parseFrequency(p.frequency),
      food: null,
      days: parseDuration(p.duration),
      nameStatus: "unverified",
    });
  });

  return { ...plan, medicines };
}

/** A plan from the photo alone, used when speech could not be understood. Written by the doctor. */
export function planFromPhoto(photo: readonly PhotoMedicine[], diagnosis: string | null, newId: () => string): Plan {
  const empty: Plan = {
    forWhom: "self",
    speaker: "doctor",
    problem: diagnosis,
    problemLocal: null,
    medicines: [],
    nextStep: null,
    nextStepLocal: null,
  };
  return mergePhoto(empty, photo, newId);
}
