import { t, type StringKey } from "@/i18n";
import { ALLERGENS, CONDITIONS, PROCEDURES, entryFor, findCodes, type LexEntry } from "@/lib/background/lexicon";
import type { BackgroundItem, ItemTopic, Since, Source } from "@/lib/background/schema";
import type { LanguageCode } from "@/lib/languages";
import { affirmedCodes, parseReactions, parseRelations, parseSince, parseTreatment } from "@/lib/interview/quick";

/** Building items from taps and typing, and showing them in the phone's language. */

const CHIP_KEYS = new Set(["diabetes", "hypertension", "thyroid", "asthma", "heart", "kidney", "arthritis", "cancer", "stroke"]);

/** The item's name in the phone's language: the chip's wording for common illnesses, else as said, else the English. */
export function itemLabel(item: BackgroundItem, lang: LanguageCode): string {
  if (item.code && CHIP_KEYS.has(item.code) && (item.topic === "conditions" || item.topic === "family")) {
    return t(lang, `hx.c.${item.code}` as StringKey);
  }
  return item.labelLocal ?? item.labelEn;
}

/** A short line under the name: since when, who, what happened. */
export function itemDetail(item: BackgroundItem, lang: LanguageCode): string | null {
  const year = (s: Since | null, inYear = false) => {
    if (!s) return null;
    if (s.childhood) return t(lang, "hx.s.childhood");
    if (s.year !== null) return t(lang, inYear ? "hx.inYear" : s.approx ? "hx.sinceAbout" : "hx.since", { year: s.year });
    return s.words;
  };
  const parts: Array<string | null> = [];
  switch (item.topic) {
    case "conditions":
      parts.push(year(item.since), ...item.treatment.map((tr) => t(lang, `hx.t.${tr}` as StringKey)));
      break;
    case "allergies":
      parts.push(...item.reaction.filter((r) => r !== "other").map((r) => t(lang, `hx.r.${r}` as StringKey)));
      break;
    case "procedures":
      parts.push(year(item.when, true));
      break;
    case "family":
      parts.push(...item.relations.filter((r) => r === "mother" || r === "father" || r === "sibling" || r === "grandparent").map((r) => t(lang, `hx.rel.${r}` as StringKey)));
      break;
    case "medicines":
      break;
  }
  const out = parts.filter(Boolean).join(" · ");
  return out || null;
}

type Base = { id: string; source: Source; lang: LanguageCode };

export function conditionChip(code: string, family: boolean, b: Base): BackgroundItem {
  const entry = entryFor(code, CONDITIONS);
  const common = {
    id: b.id,
    labelEn: entry?.en ?? code,
    labelLocal: t(b.lang, `hx.c.${code}` as StringKey),
    code,
    words: null,
    unsure: false,
    source: b.source,
  };
  return family ? { ...common, topic: "family", relations: [] } : { ...common, topic: "conditions", since: null, treatment: [] };
}

export function allergyChip(category: "medicine" | "food", b: Base): BackgroundItem {
  return {
    id: b.id,
    topic: "allergies",
    labelEn: category === "medicine" ? "A medicine (name not given)" : "A food (not named)",
    labelLocal: t(b.lang, category === "medicine" ? "hx.a.medicine" : "hx.a.food"),
    code: null,
    words: null,
    unsure: false,
    source: b.source,
    category,
    reaction: [],
  };
}

export function procedureChip(kind: "operation" | "stay", b: Base): BackgroundItem {
  return {
    id: b.id,
    topic: "procedures",
    labelEn: kind === "operation" ? "Operation (not named)" : "Hospital stay (reason not given)",
    labelLocal: t(b.lang, kind === "operation" ? "hx.p.operation" : "hx.p.stay"),
    code: null,
    words: null,
    unsure: false,
    source: b.source,
    kind,
    when: null,
  };
}

/** Rough years for the "Since when?" and "Which year?" chips; shown to the doctor as "about". */
export function chipSince(choice: "lt1" | "1to5" | "5to10" | "10plus" | "childhood", now: number): Since {
  const year = new Date(now).getFullYear();
  if (choice === "childhood") return { year: null, approx: false, childhood: true, words: null };
  const back = { lt1: 0, "1to5": 3, "5to10": 7, "10plus": 10 }[choice];
  return { year: year - back, approx: true, childhood: false, words: null };
}

/**
 * Items from typed text (or speech when the AI cannot be reached), using the
 * word lists only. Medicines are taken as typed, one per comma or "and".
 */
/** Named and not denied. Null when everything named was denied ("sugar nahi hai"): nothing to add. */
function named(words: string, list: readonly LexEntry[]): string[] | null {
  const codes = affirmedCodes(words, list);
  return codes.length === 0 && findCodes(words, list).length > 0 ? null : codes;
}

export function localItems(text: string, topic: ItemTopic, now: number, b: Omit<Base, "id">, newId: () => string): BackgroundItem[] {
  const words = text.trim().slice(0, 500);
  if (!words) return [];
  const base = (labelEn: string, code: string | null, labelLocal: string | null) => ({
    id: newId(),
    labelEn: labelEn.slice(0, 120),
    labelLocal: labelLocal?.slice(0, 160) ?? null,
    code,
    words,
    unsure: false,
    source: b.source,
  });
  switch (topic) {
    case "medicines":
      return words
        .split(/,|\band\b|\baur\b|और|\n/i)
        .map((w) => w.trim())
        .filter((w) => w.length > 1)
        .slice(0, 8)
        .map((name) => ({ ...base(name, null, null), topic: "medicines", forWhat: null, salt: null }));
    case "conditions":
    case "family": {
      const codes = named(words, CONDITIONS);
      if (!codes) return [];
      const list = codes.length ? codes.map((c) => ({ code: c as string | null, en: entryFor(c, CONDITIONS)?.en ?? c })) : [{ code: null, en: words }];
      const since = codes.length === 1 ? parseSince(words, now) : null;
      return list.map((x) =>
        topic === "family"
          ? { ...base(x.en, x.code, x.code ? null : words), topic: "family" as const, relations: parseRelations(words) }
          : { ...base(x.en, x.code, x.code ? null : words), topic: "conditions" as const, since, treatment: codes.length === 1 ? parseTreatment(words).filter((tr) => tr !== "none") : [] },
      );
    }
    case "allergies": {
      const codes = named(words, ALLERGENS);
      if (!codes) return [];
      const food = new Set(["peanut", "egg", "milk", "seafood"]);
      const list = codes.length ? codes : [null];
      return list.map((c) => ({
        ...base(c ? (entryFor(c, ALLERGENS)?.en ?? c) : words, c, c ? null : words),
        topic: "allergies" as const,
        category: c && food.has(c) ? ("food" as const) : c === "dust" ? ("other" as const) : ("medicine" as const),
        reaction: parseReactions(words),
      }));
    }
    case "procedures": {
      const codes = named(words, PROCEDURES);
      if (!codes) return [];
      const list = codes.length ? codes : [null];
      return list.map((c) => ({
        ...base(c ? (entryFor(c, PROCEDURES)?.en ?? c) : words, c, c ? null : words),
        topic: "procedures" as const,
        kind: "operation" as const,
        when: list.length === 1 ? parseSince(words, now) : null,
      }));
    }
  }
}
