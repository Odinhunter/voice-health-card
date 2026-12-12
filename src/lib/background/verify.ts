import { z } from "zod";
import { isLatinName, quoteFound } from "@/lib/evidence";
import type { Matcher } from "@/lib/medicine-resolve";
import { affirmedCodes, negatedNear, parseReactions, parseRelations, parseSince, parseTreatment, soundsUnsure } from "@/lib/interview/quick";
import { ALLERGENS, CONDITIONS, PROCEDURES, entryFor, findCodes, type LexEntry } from "./lexicon";
import {
  ALLERGY_CATEGORIES,
  ITEM_TOPICS,
  PROCEDURE_KINDS,
  TREATMENTS,
  type BackgroundItem,
  type ItemTopic,
  type Source,
} from "./schema";

/**
 * Turns what the AI read from one spoken answer into history items, keeping
 * only what the answer really says. Pure, so it is unit tested.
 *
 * - Every item must quote the answer word for word, or it is dropped.
 * - Years are worked out here from the quoted words ("10 saal se" → about
 *   2016), never taken from the AI.
 * - Treatment, who in the family, and what the reaction was are read here
 *   from the words; the AI's guess is used only if the words back it.
 * - Names come from the word list when the words match ("sugar" → Diabetes);
 *   otherwise the AI's English is kept and marked as AI-named.
 * - A hedge ("shayad") or a "no" next to the words marks the item unsure,
 *   so the read-back shows "Please check".
 */

export const TURN_INTENTS = ["answer", "none", "unknown", "declined", "question", "urgent", "unclear", "stop"] as const;
export type TurnIntent = (typeof TURN_INTENTS)[number];

const quote = z.string().max(500).nullable();
export const RawTurnItem = z.object({
  topic: z.enum(ITEM_TOPICS),
  label_en: z.string().max(200),
  label_local: z.string().max(200).nullable(),
  quote,
  since_quote: quote,
  treatment: z.array(z.enum(TREATMENTS)).max(4),
  relation_quote: quote,
  category: z.enum(ALLERGY_CATEGORIES).nullable(),
  reaction_quote: quote,
  kind: z.enum(PROCEDURE_KINDS).nullable(),
  for_what_en: z.string().max(200).nullable(),
});
export const RawTurn = z.object({
  intent: z.enum(TURN_INTENTS),
  items: z.array(RawTurnItem).max(12),
});
export type RawTurn = z.infer<typeof RawTurn>;

export interface VerifiedTurn {
  intent: TurnIntent;
  items: BackgroundItem[];
  /** Items the AI listed that the answer did not back, for logging counts only. */
  dropped: number;
}

const LISTS: Partial<Record<ItemTopic, readonly LexEntry[]>> = {
  conditions: CONDITIONS,
  family: CONDITIONS,
  allergies: ALLERGENS,
  procedures: PROCEDURES,
};

const clean = (text: string | null | undefined, max: number): string | null => {
  const t = text?.replace(/\s+/g, " ").trim();
  return t ? t.slice(0, max) : null;
};

// Said in an emergency: the interview pauses and shows the emergency numbers.
const URGENT_WORDS = [
  "chest pain", "can't breathe", "cannot breathe", "not breathing", "unconscious", "fainted", "heavy bleeding",
  "सीने में दर्द", "छाती में दर्द", "सांस नहीं आ रही", "साँस नहीं आ रही", "बेहोश", "खून बह रहा",
];

export function soundsUrgent(transcript: string): boolean {
  const t = transcript.toLowerCase();
  return URGENT_WORDS.some((w) => t.includes(w));
}

export function verifyTurn(
  raw: RawTurn,
  input: {
    transcript: string;
    now: number;
    source: Source;
    newId: () => string;
    match?: Matcher;
  },
): VerifiedTurn {
  const { transcript, now, source, newId } = input;
  const said = [transcript];
  const found = (q: string | null | undefined) => quoteFound(q, said);
  const hedged = soundsUnsure(transcript);
  const items: BackgroundItem[] = [];
  let dropped = 0;

  for (const r of raw.items) {
    if (!found(r.quote)) {
      dropped += 1;
      continue;
    }
    const q = r.quote as string;
    const list = LISTS[r.topic];
    const code = list ? (findCodes(q, list)[0] ?? findCodes(r.label_en, list)[0] ?? null) : null;
    const entry = list ? entryFor(code, list) : null;
    const labelEn = entry?.en ?? clean(r.label_en, 120);
    if (!labelEn) {
      dropped += 1;
      continue;
    }
    const base = {
      id: newId(),
      labelEn,
      labelLocal: clean(r.label_local, 160),
      code: entry?.code ?? null,
      words: clean(q, 500),
      unsure: hedged || negatedNear(transcript, q),
      source,
    };
    const sinceWords = found(r.since_quote) ? (r.since_quote as string) : null;
    const since = sinceWords ? (parseSince(sinceWords, now) ?? { year: null, approx: false, childhood: false, words: clean(sinceWords, 200) }) : null;

    switch (r.topic) {
      case "conditions": {
        // Only treatments the words back: "goli leta hoon" yes; a medicine name alone, no.
        const spoken = parseTreatment(transcript);
        items.push({ ...base, topic: "conditions", since, treatment: r.treatment.filter((t) => spoken.includes(t)) });
        break;
      }
      case "medicines": {
        // Medicine names are kept in English letters, as on the strip; a name in another script is shown as heard and marked unsure.
        const latin = isLatinName(labelEn);
        let name = labelEn;
        let salt: string | null = null;
        if (latin && input.match) {
          const m = input.match(labelEn, []);
          if (m.status === "match") {
            name = m.entry.name;
            salt = m.entry.salt;
          }
        }
        items.push({
          ...base,
          labelEn: name,
          unsure: base.unsure || !latin || (input.match ? salt === null : false),
          topic: "medicines",
          forWhat: clean(r.for_what_en, 120),
          salt,
        });
        break;
      }
      case "allergies": {
        const words = [q, found(r.reaction_quote) ? (r.reaction_quote as string) : ""].join(" ");
        items.push({ ...base, topic: "allergies", category: r.category ?? "other", reaction: parseReactions(words) });
        break;
      }
      case "procedures":
        items.push({ ...base, topic: "procedures", kind: r.kind ?? "operation", when: since });
        break;
      case "family": {
        const words = [q, found(r.relation_quote) ? (r.relation_quote as string) : ""].join(" ");
        items.push({ ...base, topic: "family", relations: parseRelations(words) });
        break;
      }
    }
  }

  let intent: TurnIntent = raw.intent;
  if (soundsUrgent(transcript)) intent = "urgent";
  else if (intent === "answer" && items.length === 0) intent = "unclear";
  else if (items.length > 0 && (intent === "none" || intent === "unclear" || intent === "unknown")) intent = "answer";
  // An answer that names an illness, allergy or operation (and does not deny it) is never "none":
  // "sugar nahi hai, bas BP hai" must not be saved as no illness.
  else if (items.length === 0 && (intent === "none" || intent === "unknown" || intent === "declined") && [CONDITIONS, ALLERGENS, PROCEDURES].some((l) => affirmedCodes(transcript, l).length > 0)) intent = "unclear";
  return { intent, items, dropped };
}
