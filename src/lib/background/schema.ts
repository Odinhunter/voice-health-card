import { z } from "zod";

/**
 * A person's health history ("background" in code; "Health history" on
 * screen): what they or their family said about long-term illnesses, regular
 * medicines, reactions, operations, family illness and habits. One record per
 * person, kept only on this phone.
 *
 * Every fact records where it came from (the person, or a family member on
 * their behalf; by voice, a tap or typing) and, when spoken, the exact words
 * it was taken from. A topic with nothing in it still says why: "none",
 * "don't know", "prefer not to say" or "skipped". That mirrors the FHIR
 * International Patient Summary, where an empty allergy list must say whether
 * it means "no known allergies" or "not asked".
 */

export const TOPICS = ["conditions", "medicines", "allergies", "procedures", "family", "habits"] as const;
export type Topic = (typeof TOPICS)[number];
/** The topics that hold items (habits are fixed answers on one screen). */
export const ITEM_TOPICS = ["conditions", "medicines", "allergies", "procedures", "family"] as const;
export type ItemTopic = (typeof ITEM_TOPICS)[number];

export const TOPIC_STATUSES = ["answered", "none", "unknown", "declined", "skipped"] as const;
export type TopicStatus = (typeof TOPIC_STATUSES)[number];

export const TREATMENTS = ["tablets", "insulin", "inhaler", "none"] as const;
export type Treatment = (typeof TREATMENTS)[number];

export const FAMILY_RELATIONS = ["mother", "father", "sibling", "grandparent", "child", "other"] as const;
export type FamilyRelation = (typeof FAMILY_RELATIONS)[number];

export const REACTIONS = ["rash", "swelling", "breathing", "vomiting", "other"] as const;
export type Reaction = (typeof REACTIONS)[number];

export const ALLERGY_CATEGORIES = ["medicine", "food", "other"] as const;
export const PROCEDURE_KINDS = ["operation", "stay"] as const;

const text = (max: number) => z.string().trim().min(1).max(max);

/** When something started (or happened): a year worked out in code from what was said, never by the AI. */
export const SinceSchema = z.object({
  /** The year, if it could be worked out from the words. */
  year: z.number().int().min(1900).max(3000).nullable(),
  /** True when the year came from "about 10 years" rather than "2015". */
  approx: z.boolean(),
  childhood: z.boolean(),
  /** The words it was taken from, kept when the year could not be worked out. */
  words: text(200).nullable(),
});
export type Since = z.infer<typeof SinceSchema>;

export const SourceSchema = z.object({
  /** "self": the person said it; "family": someone answered for them. */
  by: z.enum(["self", "family"]),
  /** The family member's name when by is "family". */
  answerer: text(60).nullable(),
  via: z.enum(["voice", "tap", "typed", "sample", "paper"]),
  at: z.number().int().nonnegative(),
});
export type Source = z.infer<typeof SourceSchema>;

const base = {
  id: text(64),
  /** English, for the doctor card. */
  labelEn: text(120),
  /** In the phone's language as the person said it, if spoken. */
  labelLocal: text(160).nullable(),
  /** A key from the word list (lexicon.ts) when the label matched one; null when the AI named it. */
  code: text(40).nullable(),
  /** The exact words the item was taken from. Null for taps. */
  words: text(500).nullable(),
  /** Said with a hedge ("maybe", "I think") or near a "no": shown with "Please check". */
  unsure: z.boolean(),
  source: SourceSchema,
};

export const ConditionItem = z.object({
  ...base,
  topic: z.literal("conditions"),
  since: SinceSchema.nullable(),
  treatment: z.array(z.enum(TREATMENTS)).max(4),
});
export const MedicineItem = z.object({
  ...base,
  topic: z.literal("medicines"),
  /** What it is for, in English, if said. */
  forWhat: text(120).nullable(),
  /** What it contains, from the list of common medicines, if matched. */
  salt: text(200).nullable(),
});
export const AllergyItem = z.object({
  ...base,
  topic: z.literal("allergies"),
  category: z.enum(ALLERGY_CATEGORIES),
  reaction: z.array(z.enum(REACTIONS)).max(5),
});
export const ProcedureItem = z.object({
  ...base,
  topic: z.literal("procedures"),
  kind: z.enum(PROCEDURE_KINDS),
  when: SinceSchema.nullable(),
});
export const FamilyItem = z.object({
  ...base,
  topic: z.literal("family"),
  relations: z.array(z.enum(FAMILY_RELATIONS)).max(6),
});

export const BackgroundItemSchema = z.discriminatedUnion("topic", [
  ConditionItem,
  MedicineItem,
  AllergyItem,
  ProcedureItem,
  FamilyItem,
]);
export type BackgroundItem = z.infer<typeof BackgroundItemSchema>;
export type ConditionItem = z.infer<typeof ConditionItem>;
export type MedicineItem = z.infer<typeof MedicineItem>;
export type AllergyItem = z.infer<typeof AllergyItem>;
export type ProcedureItem = z.infer<typeof ProcedureItem>;
export type FamilyItem = z.infer<typeof FamilyItem>;

export const HABIT_ANSWERS = ["yes", "past", "no", "declined"] as const;
export const PREGNANCY_ANSWERS = ["pregnant", "breastfeeding", "no", "declined"] as const;
export const BLOOD_GROUPS = ["A+", "A-", "B+", "B-", "AB+", "AB-", "O+", "O-", "unknown"] as const;

/** The "Quick ones": tapped, never spoken aloud. */
export const QuickSchema = z.object({
  tobacco: z.enum(HABIT_ANSWERS).optional(),
  alcohol: z.enum(HABIT_ANSWERS).optional(),
  pregnancy: z.enum(PREGNANCY_ANSWERS).optional(),
  bloodGroup: z.enum(BLOOD_GROUPS).optional(),
});
export type Quick = z.infer<typeof QuickSchema>;

export const TopicStateSchema = z.object({
  status: z.enum(TOPIC_STATUSES),
  at: z.number().int().nonnegative(),
  source: SourceSchema.optional(),
});
export type TopicState = z.infer<typeof TopicStateSchema>;

/** An interview left part-way: the topic it was on and anything noted but not yet confirmed. */
export const DraftSchema = z.object({
  topic: z.enum(TOPICS),
  pending: z.array(BackgroundItemSchema).max(40),
  at: z.number().int().nonnegative(),
});
export type InterviewDraft = z.infer<typeof DraftSchema>;

export const BackgroundSchema = z.object({
  personId: text(64),
  topics: z.partialRecord(z.enum(TOPICS), TopicStateSchema),
  items: z.array(BackgroundItemSchema).max(200),
  quick: QuickSchema,
  draft: DraftSchema.nullable(),
  updatedAt: z.number().int().nonnegative(),
});
export type Background = z.infer<typeof BackgroundSchema>;

export function emptyBackground(personId: string, now: number): Background {
  return { personId, topics: {}, items: [], quick: {}, draft: null, updatedAt: now };
}

export function itemsFor<T extends ItemTopic>(bg: Background | null, topic: T): Extract<BackgroundItem, { topic: T }>[] {
  return (bg?.items ?? []).filter((i): i is Extract<BackgroundItem, { topic: T }> => i.topic === topic);
}
