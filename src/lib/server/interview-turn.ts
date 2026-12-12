import "server-only";
import { languageInfo, type LanguageCode } from "@/lib/languages";
import { ALLERGY_CATEGORIES, ITEM_TOPICS, PROCEDURE_KINDS, TREATMENTS, type ItemTopic, type Source } from "@/lib/background/schema";
import { RawTurn, TURN_INTENTS, verifyTurn, type VerifiedTurn } from "@/lib/background/verify";
import { nullableString } from "./ai-shapes";
import { matchFromList } from "./catalogue";
import { chatJson, SarvamError } from "./sarvam";

/**
 * Reads one spoken answer in the health-history interview: what illnesses,
 * medicines, reactions, operations or family illnesses it mentions, and
 * whether it was a plain no, "don't know", a question, or an emergency.
 * Only extraction: what to ask next is decided on the phone. Every item is
 * then checked against the words (src/lib/background/verify.ts).
 */

const ITEM_SCHEMA = {
  type: "object",
  additionalProperties: false,
  required: ["topic", "label_en", "label_local", "quote", "since_quote", "treatment", "relation_quote", "category", "reaction_quote", "kind", "for_what_en"],
  properties: {
    topic: { type: "string", enum: [...ITEM_TOPICS] },
    label_en: { type: "string" },
    label_local: nullableString,
    quote: nullableString,
    since_quote: nullableString,
    treatment: { type: "array", items: { type: "string", enum: [...TREATMENTS] } },
    relation_quote: nullableString,
    category: { type: ["string", "null"], enum: [...ALLERGY_CATEGORIES, null] },
    reaction_quote: nullableString,
    kind: { type: ["string", "null"], enum: [...PROCEDURE_KINDS, null] },
    for_what_en: nullableString,
  },
};

const TURN_SCHEMA = {
  type: "object",
  additionalProperties: false,
  required: ["intent", "items"],
  properties: {
    intent: { type: "string", enum: [...TURN_INTENTS] },
    items: { type: "array", items: ITEM_SCHEMA },
  },
};

const QUESTIONS: Record<ItemTopic, string> = {
  conditions: "Do you have any long-term illness, like sugar, BP, thyroid or asthma?",
  medicines: "Do you take any medicine every day?",
  allergies: "Has any medicine or food ever given you a rash, swelling or breathing trouble?",
  procedures: "Have you ever had an operation, or stayed in hospital overnight?",
  family: "Do your parents, brothers or sisters have sugar, BP, heart disease, cancer or another long-term illness?",
};

function systemPrompt(language: LanguageCode, topic: ItemTopic, family: boolean): string {
  const lang = languageInfo(language).name;
  return [
    `You read one spoken answer in a health-history interview in India. The answer may be in ${lang}, English or a mix.`,
    family
      ? "A family member is answering about the patient (questions say 'they')."
      : "The patient is answering about themselves.",
    `The question asked was: "${QUESTIONS[topic]}"`,
    "Return intent:",
    "- answer: they named one or more things.",
    "- none: a plain no ('nahi', 'kuch nahi', 'no').",
    "- unknown: they do not know or remember.",
    "- declined: they do not want to say, or want to skip.",
    "- question: they asked a health question (for example 'should I stop my tablet?').",
    "- urgent: they describe an emergency happening now (chest pain, cannot breathe, unconscious, heavy bleeding).",
    "- stop: they want to stop or continue later.",
    "- unclear: you cannot tell.",
    "List items they say the patient HAS or HAD. Never list something they deny ('sugar nahi hai' means no item for sugar).",
    "Items may belong to any topic, not just the one asked: conditions (long-term illnesses), medicines (taken every day), allergies (medicine or food that caused a reaction), procedures (operations or overnight hospital stays), family (illness in parents, brothers, sisters, grandparents).",
    "For every item:",
    "- quote: copy the exact words from the answer that name it, character for character, in the answer's own script.",
    "- label_en: a short English name a doctor would write ('Diabetes', 'High blood pressure', 'Cataract operation'). Medicines: the brand or salt in English letters, as said.",
    `- label_local: the same short name in simple ${lang} as they said it, or null.`,
    "- since_quote: exact words saying since when or which year ('10 saal se', '2015 mein'), else null. Never calculate a year.",
    "- treatment (conditions only): tablets, insulin, inhaler or none, only if said; else [].",
    "- relation_quote (family only): exact words naming who ('mummy ko', 'papa'), else null.",
    "- category (allergies only): medicine, food or other. reaction_quote: exact words saying what happened, else null.",
    "- kind (procedures only): operation or stay.",
    "- for_what_en (medicines only): what it is for in English if said, else null.",
    "Use null for anything not said. Do not guess. Do not give advice.",
  ].join("\n");
}

export async function readTurn(
  key: string,
  input: { transcript: string; topic: ItemTopic; language: LanguageCode; source: Source },
): Promise<VerifiedTurn> {
  const raw = await chatJson(
    key,
    [
      { role: "system", content: systemPrompt(input.language, input.topic, input.source.by === "family") },
      { role: "user", content: `Answer: ${input.transcript}` },
    ],
    "health_history_turn",
    TURN_SCHEMA,
    900,
  );
  const parsed = RawTurn.safeParse(raw);
  if (!parsed.success) throw new SarvamError("upstream", 200);
  return verifyTurn(parsed.data, {
    transcript: input.transcript,
    now: Date.now(),
    source: input.source,
    newId: () => crypto.randomUUID(),
    match: matchFromList,
  });
}
