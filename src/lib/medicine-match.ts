/**
 * Matches a medicine name as speech recognition heard it ("Montac FX",
 * "dolo six fifty", "MONTEKFX") to a list of known medicines.
 *
 * A name is split into a stem (the brand word: Montek) and a variant (the part
 * that tells products apart: LC, FX, 650, GP 1). Stems are compared by how
 * they sound, so Montac and Montek are the same; variants must match exactly,
 * because that is where two different medicines differ.
 *
 * Pure: the list is passed in, so this is unit tested without the server.
 * The list holds names only. Nothing here ever supplies a dose or timing.
 */

export type CatalogueEntry = {
  name: string;
  salt: string;
  form: string;
  cat: string | null;
  generic?: boolean;
};

export type Candidate = { name: string; salt: string };

export type MatchResult =
  | { status: "match"; entry: CatalogueEntry; candidates: [] }
  | { status: "ambiguous"; entry: null; candidates: Candidate[] }
  | { status: "none"; entry: null; candidates: [] };

// Words that describe the form or pack, not which medicine it is.
const FORM_WORDS = new Set(
  `tablet tablets tab tabs capsule capsules cap caps syrup suspension injection drop drops cream gel ointment
  lotion solution liquid spray inhaler sachet powder mg mcg ml gm g`.split(/\s+/),
);

const UNITS: Record<string, number> = {
  zero: 0, one: 1, two: 2, three: 3, four: 4, five: 5, six: 6, seven: 7, eight: 8, nine: 9, ten: 10,
  eleven: 11, twelve: 12, fifteen: 15, twenty: 20, thirty: 30, forty: 40, fifty: 50, sixty: 60, seventy: 70,
  eighty: 80, ninety: 90,
};

/**
 * Spoken numbers to digits, the way strengths are said in India:
 * "six fifty" -> 650, "five hundred" -> 500, "twenty five" -> 25, "forty" -> 40.
 */
export function spokenNumbers(text: string): string {
  const words = text.toLowerCase().split(/\s+/).filter(Boolean);
  const out: string[] = [];
  let num: string | null = null;
  let lastWasTens = false;
  const flush = () => {
    if (num !== null) out.push(num);
    num = null;
    lastWasTens = false;
  };
  for (const w of words) {
    if (w === "hundred" && num !== null) {
      num = String(Number(num) * 100);
      lastWasTens = false;
      continue;
    }
    if (w === "thousand" && num !== null) {
      num = String(Number(num) * 1000);
      lastWasTens = false;
      continue;
    }
    const v = UNITS[w];
    if (v === undefined) {
      flush();
      out.push(w);
      continue;
    }
    if (num === null) {
      num = String(v);
    } else if (lastWasTens && v < 10) {
      num = String(Number(num) + v); // twenty five
    } else if (Number(num) % 100 === 0 && Number(num) >= 100) {
      num = String(Number(num) + v); // five hundred fifty
    } else {
      num = num + String(v); // six fifty -> 650
    }
    lastWasTens = v >= 20 && v % 10 === 0;
  }
  flush();
  return out.join(" ");
}

/**
 * How a word sounds, roughly: Montac and Montek both become "mntk".
 * Built for brand names said in Indian English and written by speech-to-text.
 */
export function soundKey(word: string): string {
  let w = word.toLowerCase().replace(/[^a-z]/g, "");
  if (!w) return "";
  w = w
    .replace(/ph/g, "f")
    .replace(/ck/g, "k")
    .replace(/c(?=[eiy])/g, "s")
    .replace(/[cq]/g, "k")
    .replace(/x/g, "ks")
    .replace(/w/g, "v")
    .replace(/z/g, "j")
    .replace(/y/g, "i")
    .replace(/(?<=[^aeiou])h/g, "")
    .replace(/(.)\1+/g, "$1");
  return w[0] + w.slice(1).replace(/[aeiou]/g, "");
}

/** Jaro-Winkler similarity, 0 to 1. Rewards a shared start, which suits brand names. */
export function jaroWinkler(a: string, b: string): number {
  if (a === b) return a.length ? 1 : 0;
  if (!a.length || !b.length) return 0;
  const range = Math.max(0, Math.floor(Math.max(a.length, b.length) / 2) - 1);
  const am = new Array<boolean>(a.length).fill(false);
  const bm = new Array<boolean>(b.length).fill(false);
  let matches = 0;
  for (let i = 0; i < a.length; i++) {
    for (let j = Math.max(0, i - range); j < Math.min(b.length, i + range + 1); j++) {
      if (bm[j] || a[i] !== b[j]) continue;
      am[i] = bm[j] = true;
      matches++;
      break;
    }
  }
  if (!matches) return 0;
  let t = 0;
  let k = 0;
  for (let i = 0; i < a.length; i++) {
    if (!am[i]) continue;
    while (!bm[k]) k++;
    if (a[i] !== b[k]) t++;
    k++;
  }
  const jaro = (matches / a.length + matches / b.length + (matches - t / 2) / matches) / 3;
  let prefix = 0;
  while (prefix < 4 && a[prefix] === b[prefix]) prefix++;
  return jaro + prefix * 0.1 * (1 - jaro);
}

export type ParsedName = { stem: string; variant: string };

/** "Montek LC Tablet" -> {stem: "montek", variant: "lc"}; "Dolo 650mg" -> {stem: "dolo", variant: "650"}. */
export function parseName(name: string): ParsedName {
  const words = spokenNumbers(name.replace(/[-/]/g, " "))
    .toLowerCase()
    .replace(/(\d)\s*(mg|mcg|ml|gm|g)\b/g, "$1")
    .replace(/[^a-z0-9.\s]/g, " ")
    .split(/\s+/)
    .filter((w) => w && !FORM_WORDS.has(w));
  const [stem = "", ...rest] = words;
  return { stem: stem.replace(/[^a-z0-9]/g, ""), variant: rest.join("") };
}

/** How alike two stems are: by sound, with a little weight on spelling. */
export function stemSimilarity(a: string, b: string): number {
  if (!a || !b) return 0;
  if (a === b) return 1;
  const ka = soundKey(a);
  const kb = soundKey(b);
  const sound = ka && kb ? jaroWinkler(ka, kb) : 0;
  return 0.6 * sound + 0.4 * jaroWinkler(a, b);
}

/** True if two names in a plan are the same brand (Montac FX and Montek LC are; Montek and Telma are not). */
export function sameStem(a: string, b: string): boolean {
  return stemSimilarity(parseName(a).stem, parseName(b).stem) >= 0.9;
}

export function sameVariant(a: string, b: string): boolean {
  return parseName(a).variant === parseName(b).variant;
}

const CONFIDENT = 0.9;
const POSSIBLE = 0.85;
const MARGIN = 0.05;

type Family = { stem: string; entries: { entry: CatalogueEntry; variant: string }[] };

export type Catalogue = {
  families: Map<string, Family>;
  /** Families grouped by the first letter of the stem's sound key, so only a few are compared. */
  byKey: Map<string, Family[]>;
};

/** Builds the lookup once. 2,000 entries take a few milliseconds. */
export function buildCatalogue(entries: readonly CatalogueEntry[]): Catalogue {
  const families = new Map<string, Family>();
  for (const entry of entries) {
    const { stem, variant } = entry.generic ? { stem: entry.name.toLowerCase().replace(/[^a-z0-9]/g, ""), variant: "" } : parseName(entry.name);
    if (!stem) continue;
    const fam = families.get(stem) ?? { stem, entries: [] };
    if (!fam.entries.some((e) => e.variant === variant)) fam.entries.push({ entry, variant });
    families.set(stem, fam);
  }
  const byKey = new Map<string, Family[]>();
  for (const fam of families.values()) {
    const k = soundKey(fam.stem)[0] ?? fam.stem[0];
    const list = byKey.get(k) ?? [];
    list.push(fam);
    byKey.set(k, list);
  }
  return { families, byKey };
}

function bestFamilies(cat: Catalogue, stem: string): { fam: Family; score: number }[] {
  const k = soundKey(stem)[0] ?? stem[0];
  const pool = cat.byKey.get(k) ?? [];
  return pool
    .map((fam) => ({ fam, score: stemSimilarity(stem, fam.stem) }))
    .filter((s) => s.score >= POSSIBLE)
    .sort((a, b) => b.score - a.score);
}

/**
 * The product in a family that the said variant names: an exact match first,
 * then the only product whose variant starts with it ("625" -> "625duo").
 */
function findVariant(fam: Family, said: string): Family["entries"][number] | undefined {
  const exact = fam.entries.find((e) => e.variant === said);
  if (exact || !said) return exact;
  const starts = fam.entries.filter((e) => e.variant.startsWith(said));
  return starts.length === 1 ? starts[0] : undefined;
}

function orderByCategory(list: CatalogueEntry[], categories: readonly string[]): CatalogueEntry[] {
  if (!categories.length) return list;
  const rank = (e: CatalogueEntry) => (e.cat && categories.includes(e.cat) ? 0 : 1);
  return [...list].sort((a, b) => rank(a) - rank(b));
}

const toCandidate = (e: CatalogueEntry): Candidate => ({ name: e.name, salt: e.salt });

function matchParsed(cat: Catalogue, parsed: ParsedName, categories: readonly string[]): MatchResult & { score: number } {
  const none = { status: "none" as const, entry: null, candidates: [] as [], score: 0 };
  if (parsed.stem.length < 3) return none;
  let ranked = bestFamilies(cat, parsed.stem);
  if (!ranked.length) return none;
  // When a variant was said, a sound-alike brand that has no such product is
  // not a real rival: "Montac FX" is Montek FX, not Monotax.
  if (parsed.variant) {
    const withVariant = ranked.filter((r) => findVariant(r.fam, parsed.variant));
    if (withVariant.length) ranked = withVariant;
  }
  const [first, second] = ranked;
  const clear = first.score >= CONFIDENT && (!second || first.score - second.score >= MARGIN || first.score === 1);
  const fam = first.fam;

  // A generic name (Paracetamol) has no variants; anything said after it is the strength.
  const generic = fam.entries.length === 1 && fam.entries[0].entry.generic;
  let exact = generic ? fam.entries[0] : findVariant(fam, parsed.variant);
  // Only one product under this name and no variant said: it is that one.
  if (!exact && !parsed.variant && fam.entries.length === 1) exact = fam.entries[0];

  if (clear && exact) return { status: "match", entry: exact.entry, candidates: [], score: first.score };

  // Close, but not sure which product: offer the closest few, never pick one.
  const pool = exact ? [exact.entry] : fam.entries.map((e) => e.entry);
  if (!clear && second) pool.push(...second.fam.entries.map((e) => e.entry));
  const candidates = orderByCategory(pool, categories).slice(0, 3).map(toCandidate);
  return { status: "ambiguous", entry: null, candidates, score: first.score };
}

/**
 * Matches one heard name. `categories` (from the problem the doctor named)
 * only changes the order of suggestions; it never makes a match certain.
 */
export function matchMedicine(cat: Catalogue, heard: string, categories: readonly string[] = []): MatchResult {
  const parsed = parseName(heard);
  let best = matchParsed(cat, parsed, categories);
  // "MONTEKFX" written as one word: try splitting a short variant off the end.
  if (best.status !== "match" && !parsed.variant && parsed.stem.length >= 6) {
    for (let cut = 1; cut <= 3; cut++) {
      const tryParsed = { stem: parsed.stem.slice(0, -cut), variant: parsed.stem.slice(-cut) };
      const r = matchParsed(cat, tryParsed, categories);
      if (r.status === "match" || (r.status === "ambiguous" && best.status === "none")) best = r;
      if (best.status === "match") break;
    }
  }
  return best.status === "match"
    ? { status: "match", entry: best.entry, candidates: [] }
    : best.status === "ambiguous"
      ? { status: "ambiguous", entry: null, candidates: best.candidates }
      : { status: "none", entry: null, candidates: [] };
}

/** Broad categories hinted by the problem the doctor named, to order suggestions. */
const PROBLEM_HINTS: [RegExp, string[]][] = [
  [/cold|cough|allerg|sneez|runny|nose|asthma|wheez|breath|sinus|throat/i, ["allergy", "cough"]],
  [/fever|pain|ache|headache|body ?ache|injur|sprain|arthrit|joint/i, ["pain"]],
  [/acid|gas|stomach|vomit|nausea|loose motion|diarr|constipat|indigestion|ulcer/i, ["stomach"]],
  [/infect|uti|urine infection|tonsil|typhoid|wound|pus/i, ["antibiotic"]],
  [/sugar|diabet/i, ["diabetes"]],
  [/bp|blood pressure|hypertens|heart|chest pain/i, ["bp-heart", "cholesterol-blood"]],
  [/cholesterol|lipid/i, ["cholesterol-blood"]],
  [/thyroid/i, ["thyroid"]],
  [/weak|vitamin|calcium|anaemi|anemi|iron/i, ["vitamins"]],
  [/anxiety|depress|sleep|seizure|fits|epilep|migraine|vertigo|nerve/i, ["mind-nerves"]],
  [/skin|rash|itch|fungal|ringworm/i, ["skin-fungal"]],
];

export function categoriesFor(problem: string | null | undefined): string[] {
  if (!problem) return [];
  return [...new Set(PROBLEM_HINTS.filter(([re]) => re.test(problem)).flatMap(([, cats]) => cats))];
}

/** Each salt in "Levocetirizine + Montelukast", lowercased. */
export function saltsOf(salt: string | null | undefined): string[] {
  if (!salt) return [];
  return salt
    .toLowerCase()
    .split("+")
    .map((s) => s.trim())
    .filter(Boolean);
}
