import { z } from "zod";
import { CONDITIONS, entryFor, findCodes } from "@/lib/background/lexicon";
import type { Background, BackgroundItem, Source } from "@/lib/background/schema";
import { PAPER_KINDS, type Paper, type PaperKind, type PaperReading, type PaperTest } from "./schema";

/**
 * Everything the vision model says about a paper passes through here before
 * it is saved: the JSON is checked against a strict shape, dates are read in
 * code (day first, as Indian papers print them), high/low is worked out only
 * from the range printed on the paper, and the name on the paper is compared
 * with the person's. Pure functions, so they are unit tested.
 */

const MONTHS: Record<string, number> = {
  jan: 1, feb: 2, mar: 3, apr: 4, may: 5, jun: 6, jul: 7, aug: 8, sep: 9, sept: 9, oct: 10, nov: 11, dec: 12,
};

function iso(y: number, m: number, d: number, now: number): string | null {
  if (y < 100) y += y > (new Date(now).getFullYear() % 100) + 1 ? 1900 : 2000;
  const date = new Date(Date.UTC(y, m - 1, d));
  if (date.getUTCFullYear() !== y || date.getUTCMonth() !== m - 1 || date.getUTCDate() !== d) return null;
  if (y < 1950 || date.getTime() > now + 36 * 60 * 60 * 1000) return null;
  return `${y}-${String(m).padStart(2, "0")}-${String(d).padStart(2, "0")}`;
}

/**
 * A printed date as YYYY-MM-DD, or null when it cannot be read for sure.
 * Numbers are read day first (03/04/2024 is 3 April), as in India. Future
 * dates and dates before 1950 are refused rather than guessed.
 */
export function parsePrintedDate(textIn: string | null, now: number): string | null {
  if (!textIn) return null;
  const s = textIn.toLowerCase().replace(/(\d)(st|nd|rd|th)\b/g, "$1");
  let m = s.match(/\b(\d{4})[-/.](\d{1,2})[-/.](\d{1,2})\b/);
  if (m) return iso(+m[1], +m[2], +m[3], now);
  m = s.match(/\b(\d{1,2})[-/. ](\d{1,2})[-/. ](\d{4}|\d{2})\b/);
  if (m) return iso(+m[3], +m[2], +m[1], now);
  m = s.match(/\b(\d{1,2})[-/ .,]*([a-z]{3,9})[-/ .,]*(\d{4}|\d{2})\b/);
  if (m && MONTHS[m[2].slice(0, 3)]) return iso(+m[3], MONTHS[m[2].slice(0, 3)], +m[1], now);
  m = s.match(/\b([a-z]{3,9})[-/ .]*(\d{1,2})[, ]+(\d{4})\b/);
  if (m && MONTHS[m[1].slice(0, 3)]) return iso(+m[3], MONTHS[m[1].slice(0, 3)], +m[2], now);
  return null;
}

const TITLES = new Set(["mr", "mrs", "ms", "miss", "smt", "shri", "sri", "shrimati", "km", "kumari", "master", "baby", "dr", "late", "md", "mst", "b/o", "s/o", "d/o", "w/o"]);

function nameWords(name: string): string[] {
  return name
    .toLowerCase()
    .normalize("NFKD")
    .replace(/[\u0300-\u036f]/g, "")
    .split(/[^a-z\u0900-\u0dff]+/)
    .filter((t) => t.length > 0 && !TITLES.has(t));
}

/**
 * Whether the name printed on the paper is this person. Families share a
 * surname, so the first name decides:
 * - "match": the person's first name is on the paper ("Mr. Ramesh Sharma"),
 *   or its initial with a shared surname ("R. Sharma").
 * - "mismatch": another first name is printed ("Lakshmi Sharma" on Ramesh's page).
 * - "none": no name, or only a surname, which cannot tell family members apart.
 * A mismatch never blocks: the family is asked.
 */
export function nameCheck(printed: string | null, personName: string): "match" | "mismatch" | "none" {
  if (!printed) return "none";
  const paper = nameWords(printed);
  const person = nameWords(personName);
  if (!paper.length || !person.length) return "none";
  const [first, ...rest] = person;
  if (paper.includes(first)) return "match";
  const initials = paper.filter((w) => w.length === 1);
  const full = paper.filter((w) => w.length >= 3);
  const sharedSurname = rest.some((r) => r.length >= 3 && full.includes(r));
  if (sharedSurname && initials.includes(first[0])) return "match";
  // A full name on the paper that is not one of theirs: someone else (a single-word name included).
  const others = full.filter((w) => !person.includes(w));
  if (others.length > 0) return "mismatch";
  if (initials.length > 0 && !initials.includes(first[0])) return "mismatch";
  return "none";
}

const num = (s: string): number | null => {
  const m = s.replace(/,(?=\d{3}\b)/g, "").match(/-?\d+(?:\.\d+)?/);
  return m ? Number(m[0]) : null;
};

/**
 * High or low against the range printed on the paper, or null. Only when both
 * the value and the range are plain numbers: "70-110", "< 200", "upto 5.0",
 * "> 40". Nothing is judged from general knowledge.
 */
export function outsideRange(value: string, range: string | null): "high" | "low" | null {
  if (!range) return null;
  const v = num(value);
  if (v === null || /[<>]/.test(value)) return null;
  const r = range.toLowerCase().replace(/,(?=\d{3}\b)/g, "");
  let m = r.match(/(-?\d+(?:\.\d+)?)\s*(?:-|–|—|to)\s*(-?\d+(?:\.\d+)?)/);
  if (m) {
    const lo = Number(m[1]);
    const hi = Number(m[2]);
    if (lo > hi) return null;
    return v < lo ? "low" : v > hi ? "high" : null;
  }
  m = r.match(/(?:<|≤|<=|upto|up to|less than|below)\s*(\d+(?:\.\d+)?)/);
  if (m) return v > Number(m[1]) ? "high" : null;
  m = r.match(/(?:>|≥|>=|more than|above)\s*(\d+(?:\.\d+)?)/);
  if (m) return v < Number(m[1]) ? "low" : null;
  return null;
}

/** H, High, ↑ and so on as printed; anything else is no flag. */
export function printedFlag(flag: unknown): "high" | "low" | null {
  if (typeof flag !== "string") return null;
  const f = flag.trim().toLowerCase();
  if (["h", "high", "↑", "hi", "abnormal high", "*h"].includes(f)) return "high";
  if (["l", "low", "↓", "lo", "abnormal low", "*l"].includes(f)) return "low";
  return null;
}

const WORD_RESULTS = /^(positive|negative|nil|absent|present|trace|reactive|non[- ]?reactive|normal|abnormal|detected|not detected|seen|not seen|clear|turbid|pale yellow|yellow|straw|\+{1,4})$/i;

/** A value that reads as a result: has a number, or is a word like "positive" or "nil". */
export function looksLikeResult(value: string): boolean {
  return /\d/.test(value) || WORD_RESULTS.test(value.trim());
}

// The model's answer, before checks: loose, every field optional.
const str = (max: number) => z.preprocess((v) => (typeof v === "string" && v.trim() ? v.trim().slice(0, max) : typeof v === "number" ? String(v) : null), z.string().nullable());
const RawReading = z.object({
  kind: z.preprocess((v) => (typeof v === "string" ? v.trim().toLowerCase() : v), z.string()).optional(),
  date: str(40).optional(),
  facility: str(120).optional(),
  doctor: str(80).optional(),
  patientName: str(80).optional(),
  tests: z
    .array(z.object({ name: str(80), value: str(40), unit: str(30).optional(), range: str(60).optional(), flag: z.unknown().optional() }))
    .max(80)
    .optional()
    .catch([]),
  diagnoses: z.array(str(160)).max(20).optional().catch([]),
  medicines: z.array(z.object({ name: str(80), strength: str(40).optional() })).max(30).optional().catch([]),
  procedures: z.array(str(160)).max(10).optional().catch([]),
});

export const UNCLEAR_NAME = "name not clear";

/**
 * A medicine name with only a form and numbers left ("Tab. 500", "Cap 1-0-1")
 * has no readable name: it is kept, so the doctor knows there was one, but
 * says so instead of passing "Tab." off as a name.
 */
export function medicineName(name: string): string {
  const rest = name
    .toLowerCase()
    .replace(/\b(tab|tabs|tablet|cap|caps|capsule|syp|syr|syrup|inj|injection|oint|drops?|susp|mg|ml|mcg|gm?|iu)\b\.?/g, " ")
    .replace(/[^a-z\u0900-\u0dff]+/g, "");
  return rest.length >= 2 ? name : UNCLEAR_NAME;
}

/** "Amlodipine 5 mg", or "name not clear (500)". */
export function medicineLabel(m: { name: string; strength: string | null }): string {
  if (m.name === UNCLEAR_NAME) return m.strength ? `${UNCLEAR_NAME} (${m.strength})` : UNCLEAR_NAME;
  return m.strength && !m.name.includes(m.strength) ? `${m.name} ${m.strength}` : m.name;
}

const KIND_WORDS: Record<string, PaperKind> = { report: "lab", "lab report": "lab", test: "lab", discharge: "discharge", "discharge summary": "discharge", rx: "prescription" };

/** The model's reply as a checked reading, or null when it is not readable JSON of the right shape. */
export function parsePaperAnswer(answer: string, now: number): PaperReading | null {
  const match = answer.match(/\{[\s\S]*\}/);
  if (!match) return null;
  let raw: unknown;
  try {
    raw = JSON.parse(match[0]);
  } catch {
    return null;
  }
  const parsed = RawReading.safeParse(raw);
  if (!parsed.success) return null;
  const r = parsed.data;
  const kindWord = r.kind ?? "other";
  const kind: PaperKind = (PAPER_KINDS as readonly string[]).includes(kindWord) ? (kindWord as PaperKind) : (KIND_WORDS[kindWord] ?? "other");
  const tests: PaperTest[] = [];
  for (const t of r.tests ?? []) {
    if (!t.name || !t.value) continue;
    const range = t.range ?? null;
    tests.push({
      name: t.name,
      value: t.value,
      unit: t.unit ?? null,
      range,
      flag: printedFlag(t.flag),
      outside: outsideRange(t.value, range),
      unclear: !looksLikeResult(t.value),
    });
  }
  const dateText = r.date ?? null;
  const list = (xs: Array<string | null> | undefined) => [...new Set((xs ?? []).filter((x): x is string => !!x))];
  return {
    kind,
    dateText,
    date: parsePrintedDate(dateText, now),
    facility: r.facility ?? null,
    doctor: r.doctor ?? null,
    patientName: r.patientName ?? null,
    tests,
    diagnoses: list(r.diagnoses),
    medicines: (r.medicines ?? []).flatMap((m) => {
      if (!m.name) return [];
      const name = medicineName(m.name);
      // "Tab. 500": the number is the strength, kept with the unclear name.
      const strength = m.strength ?? (name === UNCLEAR_NAME ? (m.name.match(/\d+(?:\.\d+)?\s*(?:mg|ml|mcg|g)?/i)?.[0] ?? null) : null);
      return [{ name, strength }];
    }),
    procedures: list(r.procedures),
  };
}

/** A page with nothing on it worth showing (blank, blurred, or not a medical paper). */
export function isEmptyReading(r: PaperReading): boolean {
  return !r.tests.length && !r.diagnoses.length && !r.medicines.length && !r.procedures.length && !r.facility && !r.doctor && !r.patientName && !r.date;
}

/**
 * The pages' readings as one: the first page's kind, date, place and name
 * (later pages fill gaps), and every test, diagnosis and medicine once.
 */
export function mergeReadings(readings: ReadonlyArray<PaperReading | null>): PaperReading | null {
  const rs = readings.filter((r): r is PaperReading => !!r);
  if (!rs.length) return null;
  const first = <K extends "dateText" | "date" | "facility" | "doctor" | "patientName">(k: K) => rs.find((r) => r[k])?.[k] ?? null;
  const seen = new Set<string>();
  const tests = rs.flatMap((r) => r.tests).filter((t) => {
    const k = `${t.name.toLowerCase()}|${t.value}`;
    if (seen.has(k)) return false;
    seen.add(k);
    return true;
  });
  const uniq = (xs: string[]) => [...new Map(xs.map((x) => [x.toLowerCase(), x])).values()];
  const meds = new Map(rs.flatMap((r) => r.medicines).map((m) => [m.name.toLowerCase(), m]));
  return {
    kind: rs.find((r) => r.kind !== "other")?.kind ?? "other",
    dateText: first("dateText"),
    date: first("date"),
    facility: first("facility"),
    doctor: first("doctor"),
    patientName: first("patientName"),
    tests: tests.slice(0, 80),
    diagnoses: uniq(rs.flatMap((r) => r.diagnoses)).slice(0, 20),
    medicines: [...meds.values()].slice(0, 30),
    procedures: uniq(rs.flatMap((r) => r.procedures)).slice(0, 10),
  };
}

export const paperReading = (paper: Paper) => mergeReadings(paper.pageReadings);

/** The paper's date to show and sort by: the family's, else the one read from the paper, else when it was added. */
export function paperDate(paper: Paper): string | null {
  return paper.date ?? paperReading(paper)?.date ?? null;
}

export function sortPapers(papers: readonly Paper[]): Paper[] {
  const key = (p: Paper) => paperDate(p) ?? new Date(p.addedAt).toISOString().slice(0, 10);
  return [...papers].sort((a, b) => key(b).localeCompare(key(a)) || b.addedAt - a.addedAt);
}

/** "Kidney function within normal limits", "No evidence of TB": findings that say nothing is wrong. */
const NORMAL_FINDING = /\b(normal|wnl|within (normal )?limits?|no evidence|no sign|not seen|not detected|negative|ruled out|unremarkable|nil|absent|no abnormality|nad)\b/i;

export function isNormalFinding(text: string): boolean {
  return NORMAL_FINDING.test(text);
}

/**
 * Illnesses and medicines on a confirmed paper that the health history does
 * not have yet, offered to add with one tap each. Never added automatically.
 */
export function suggestionsFrom(paper: Paper, bg: Background | null, now: number, by: Source["by"] = "self"): BackgroundItem[] {
  const reading = paperReading(paper);
  if (!reading) return [];
  const have = new Set((bg?.items ?? []).flatMap((i) => [i.labelEn.toLowerCase(), ...(i.code ? [`code:${i.topic}:${i.code}`] : [])]));
  const source: Source = { by, answerer: null, via: "paper", at: now };
  const out: BackgroundItem[] = [];
  for (const d of reading.diagnoses) {
    // A normal finding is never offered as an illness, even when it names an organ.
    if (isNormalFinding(d)) continue;
    const code = findCodes(d, CONDITIONS)[0] ?? null;
    const labelEn = entryFor(code, CONDITIONS)?.en ?? d;
    if (have.has(labelEn.toLowerCase()) || (code && have.has(`code:conditions:${code}`))) continue;
    have.add(labelEn.toLowerCase());
    out.push({ id: `paper-${paper.id}-c-${out.length}`, topic: "conditions", labelEn, labelLocal: null, code, words: d, unsure: false, source, since: null, treatment: [] });
  }
  for (const m of reading.medicines) {
    if (m.name === UNCLEAR_NAME) continue;
    const labelEn = m.strength && !m.name.includes(m.strength) ? `${m.name} ${m.strength}` : m.name;
    if (have.has(labelEn.toLowerCase()) || have.has(m.name.toLowerCase())) continue;
    have.add(labelEn.toLowerCase());
    out.push({ id: `paper-${paper.id}-m-${out.length}`, topic: "medicines", labelEn, labelLocal: null, code: null, words: labelEn, unsure: false, source, forWhat: null, salt: null });
  }
  return out;
}

/** The history with one suggested item added (tapped "Add"), and its topic marked answered if it was not. */
export function addSuggestion(bg: Background, item: BackgroundItem, now: number): Background {
  if (bg.items.some((i) => i.id === item.id)) return bg;
  const state = bg.topics[item.topic];
  const topics = state?.status === "answered" ? bg.topics : { ...bg.topics, [item.topic]: { status: "answered" as const, at: now, source: item.source } };
  return { ...bg, topics, items: [...bg.items, item].slice(0, 200), updatedAt: now };
}

// ---- Checking a PDF reading against the PDF's own text ----

const NAME_STOP = new Set(["total", "serum", "blood", "level", "test", "value", "count", "and", "the", "of"]);
const lettersOf = (s: string) => s.toLowerCase().normalize("NFKD").replace(/[^a-z0-9]+/g, " ").trim();

/** Numbers in a piece of text, with Indian and Western digit grouping removed ("1,20,000" is 120000). Digits inside words (HbA1c) are not numbers. */
export function numbersOf(text: string): number[] {
  return (text.match(/(?<![A-Za-z\d.])\d[\d,]*(?:\.\d+)?(?![A-Za-z])/g) ?? [])
    .map((n) => Number(n.replace(/,/g, "")))
    .filter((n) => Number.isFinite(n));
}

/**
 * The test's value appears printed on the same line as its name in the PDF's
 * text. Only ever confirms: a miss shows nothing (tables are not always laid
 * out in lines), so it never casts doubt on a correct reading.
 */
export function foundInPdf(test: PaperTest, lines: string[]): boolean {
  const names = lettersOf(test.name).split(" ").filter((w) => w.length >= 3 && !NAME_STOP.has(w));
  if (!names.length) return false;
  const nums = numbersOf(test.value);
  const word = nums.length ? null : lettersOf(test.value);
  if (!nums.length && !word) return false;
  return lines.some((line) => {
    const words = new Set(lettersOf(line).split(" "));
    if (!names.some((n) => words.has(n))) return false;
    if (word) return ` ${lettersOf(line)} `.includes(` ${word} `);
    const onLine = numbersOf(line);
    return onLine.some((n) => Math.abs(n - nums[0]) < 1e-9);
  });
}

/** Marks each test found in the PDF's text; a page with no text (scanned) is left as it is. */
export function checkAgainstPdf(reading: PaperReading, lines: string[] | undefined): PaperReading {
  if (!lines?.length) return reading;
  return { ...reading, tests: reading.tests.map((t) => (foundInPdf(t, lines) ? { ...t, inPdf: true } : t)) };
}
