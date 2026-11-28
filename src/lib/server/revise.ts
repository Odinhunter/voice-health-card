import "server-only";
import { z } from "zod";
import {
  isLatinName,
  quoteFound,
  supportsDays,
  supportsFood,
  supportsStrength,
  supportsTiming,
} from "@/lib/evidence";
import { languageInfo, type LanguageCode } from "@/lib/languages";
import { closestName } from "@/lib/match";
import { FOODS, PlanSchema, TIMINGS, normalizeStrength, sortTimings, type Medicine, type Plan } from "@/lib/plan";
import { chatJson } from "./sarvam";

/**
 * Handles the patient's spoken answer to "Is this right?": yes, no, or a
 * correction like "Amlodipine is in the morning, not at night". Only the field
 * they mention changes, and every change must quote what they just said.
 */

export const INTENTS = ["confirm", "change", "reject", "unclear"] as const;
export type Intent = (typeof INTENTS)[number];

const nullableString = { type: ["string", "null"] };

const CHANGE_SCHEMA = {
  type: "object",
  additionalProperties: false,
  required: [
    "target", "action", "medicine_name", "name", "name_quote", "strength", "strength_quote", "timing", "timing_quote",
    "food", "food_quote", "days", "days_quote", "text", "text_local", "text_quote",
  ],
  properties: {
    target: { type: "string", enum: ["medicine", "problem", "next_step"] },
    action: { type: "string", enum: ["update", "add", "remove"] },
    medicine_name: nullableString,
    name: nullableString,
    name_quote: nullableString,
    strength: nullableString,
    strength_quote: nullableString,
    timing: { type: ["array", "null"], items: { type: "string", enum: [...TIMINGS] } },
    timing_quote: nullableString,
    food: { type: ["string", "null"], enum: [...FOODS, null] },
    food_quote: nullableString,
    days: { type: ["integer", "null"] },
    days_quote: nullableString,
    text: nullableString,
    text_local: nullableString,
    text_quote: nullableString,
  },
};

const REVISE_SCHEMA = {
  type: "object",
  additionalProperties: false,
  required: ["intent", "changes"],
  properties: {
    intent: { type: "string", enum: [...INTENTS] },
    changes: { type: "array", items: CHANGE_SCHEMA },
  },
};

const q = z.string().max(500).nullable();
export const RawChange = z.object({
  target: z.enum(["medicine", "problem", "next_step"]),
  action: z.enum(["update", "add", "remove"]),
  medicine_name: z.string().max(120).nullable(),
  name: z.string().max(120).nullable(),
  name_quote: q,
  strength: z.string().max(60).nullable(),
  strength_quote: q,
  timing: z.array(z.enum(TIMINGS)).max(8).nullable(),
  timing_quote: q,
  food: z.enum(FOODS).nullable(),
  food_quote: q,
  days: z.number().int().nullable(),
  days_quote: q,
  text: z.string().max(300).nullable(),
  text_local: z.string().max(400).nullable(),
  text_quote: q,
});
export const RawRevision = z.object({ intent: z.enum(INTENTS), changes: z.array(RawChange).max(10) });
export type RawRevision = z.infer<typeof RawRevision>;

function systemPrompt(language: LanguageCode): string {
  const lang = languageInfo(language).name;
  return [
    "A patient in India was read back their consultation plan and asked 'Is this right?'. You get the plan as JSON and their spoken reply.",
    "Decide the intent:",
    "- confirm: they agree (for example 'yes', 'haan', 'sahi hai', 'correct').",
    "- change: they say what is wrong and what it should be.",
    "- reject: they say it is wrong but not what to change.",
    "- unclear: you cannot tell.",
    "For 'change', list only the changes they asked for. Never change anything they did not mention.",
    "- target 'medicine' with action 'update': medicine_name is the medicine's name exactly as it appears in the plan; fill only the fields they corrected and leave the rest null.",
    "- action 'add' for a medicine missing from the plan; action 'remove' for one they say was not prescribed.",
    "- target 'problem' or 'next_step': text in short English, text_local in simple spoken " + lang + ".",
    "For every value, copy into its *_quote field the exact words from the reply (or its English translation) that say it, character for character.",
    "Medicine names stay in English letters. 'Twice a day' means morning and night.",
  ].join("\n");
}

export async function revisePlan(
  key: string,
  input: { plan: Plan; reply: string; replyEnglish: string; language: LanguageCode },
) {
  const planForModel = {
    problem: input.plan.problem,
    next_step: input.plan.nextStep,
    medicines: input.plan.medicines.map((m) => ({ name: m.name, strength: m.strength, timing: m.timing, food: m.food, days: m.days })),
  };
  const raw = await chatJson(
    key,
    [
      { role: "system", content: systemPrompt(input.language) },
      {
        role: "user",
        content: `Plan:\n${JSON.stringify(planForModel)}\n\nReply:\n${input.reply}\n\nEnglish translation of the reply:\n${input.replyEnglish}`,
      },
    ],
    "plan_revision",
    REVISE_SCHEMA,
  );
  const parsed = RawRevision.safeParse(raw);
  if (!parsed.success) throw new Error("The AI returned an unexpected shape.");
  return applyRevision(input.plan, parsed.data, [input.reply, input.replyEnglish], () => crypto.randomUUID());
}

const clean = (text: string | null, max: number) => {
  const t = text?.replace(/\s+/g, " ").trim();
  return t ? t.slice(0, max) : null;
};

/**
 * Applies only the supported changes. Pure, so it is unit tested.
 * Returns the intent actually acted on: a "change" with nothing usable becomes "unclear".
 */
export function applyRevision(plan: Plan, raw: RawRevision, sources: string[], newId: () => string) {
  if (raw.intent !== "change") return { intent: raw.intent, plan, changed: [] as string[] };

  const backed = (value: unknown, quote: string | null, ok: (q: string) => boolean = () => true) =>
    value !== null && value !== undefined && !!quote && quoteFound(quote, sources) && ok(quote);

  const next: Plan = structuredClone(plan);
  const changed: string[] = [];

  for (const c of raw.changes) {
    if (c.target === "problem" || c.target === "next_step") {
      const text = clean(c.text, 200);
      if (!backed(text, c.text_quote)) continue;
      if (c.target === "problem") {
        next.problem = text;
        next.problemLocal = clean(c.text_local, 300);
      } else {
        next.nextStep = text;
        next.nextStepLocal = clean(c.text_local, 300);
      }
      changed.push(c.target);
      continue;
    }

    const index = c.medicine_name ? closestName(c.medicine_name, next.medicines.map((m) => m.name)) : -1;

    if (c.action === "remove") {
      // Removing needs the medicine to be named in what they said.
      if (index >= 0 && c.medicine_name && quoteFound(c.name_quote ?? c.medicine_name, sources)) {
        changed.push(`remove ${next.medicines[index].name}`);
        next.medicines.splice(index, 1);
      }
      continue;
    }

    const name = clean(c.name, 80);
    const strength = clean(c.strength, 40);
    const days = c.days !== null && c.days >= 1 && c.days <= 3650 ? c.days : null;
    const update: Partial<Medicine> = {};
    if (backed(name, c.name_quote) && name) {
      update.name = name;
      update.nameStatus = isLatinName(name) ? "unverified" : "unclear";
    }
    if (backed(strength, c.strength_quote, (qt) => supportsStrength(qt, strength ?? "")) && strength) {
      update.strength = normalizeStrength(strength);
    }
    if (c.timing && c.timing.length > 0 && backed(c.timing, c.timing_quote, supportsTiming)) {
      update.timing = sortTimings(c.timing);
    }
    if (backed(c.food, c.food_quote, supportsFood)) update.food = c.food;
    if (backed(days, c.days_quote, (qt) => supportsDays(qt, days ?? 0))) update.days = days;

    if (c.action === "update" && index >= 0 && Object.keys(update).length > 0) {
      next.medicines[index] = { ...next.medicines[index], ...update };
      changed.push(`update ${next.medicines[index].name}: ${Object.keys(update).filter((k) => k !== "nameStatus").join(", ")}`);
    } else if (c.action === "add" && update.name && next.medicines.length < 12) {
      next.medicines.push({
        id: newId(),
        name: update.name,
        strength: update.strength ?? null,
        timing: update.timing ?? [],
        food: update.food ?? null,
        days: update.days ?? null,
        nameStatus: update.nameStatus ?? "unclear",
      });
      changed.push(`add ${update.name}`);
    }
  }

  if (changed.length === 0) return { intent: "unclear" as const, plan, changed };
  return { intent: "change" as const, plan: PlanSchema.parse(next), changed };
}
