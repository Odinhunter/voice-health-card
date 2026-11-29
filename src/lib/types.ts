import type { LanguageCode } from "./languages";
import type { Plan } from "./plan";

/** A confirmed consultation, stored only on this device. */
export interface Visit {
  id: string;
  /** Whose visit this was (a Person id). */
  personId: string;
  createdAt: number;
  plan: Plan;
  transcript: string;
  english: string;
  /** The person's language when this was recorded. */
  language: LanguageCode;
  /** The original recording (WAV), or null for samples without one. */
  audio: ArrayBuffer | null;
  audioType: string | null;
  /** URL of a bundled recording, used by the sample consultation. */
  audioUrl?: string;
  /** The prescription photo (JPEG), if one was taken. */
  photo?: ArrayBuffer | null;
  photoType?: string | null;
  /** URL of a bundled prescription image, used by the sample consultation. */
  photoUrl?: string;
  sample: boolean;
}

/** Usual meal times in minutes after midnight; reminders are worked out from these. */
export interface MealTimes {
  breakfast: number;
  lunch: number;
  dinner: number;
}

export interface Settings {
  /** Language of the screens, chosen by the phone holder. Read-backs use each person's own language. */
  language: LanguageCode | null;
  meals: MealTimes;
  /** The phone holder. Null until onboarding is finished. */
  ownerId: string | null;
  /** Who the next visit is for; the last person picked. */
  activePersonId: string | null;
  /** The made-up sample family is on this phone. */
  sampleFamily: boolean;
}

export const DEFAULT_SETTINGS: Settings = {
  language: null,
  meals: { breakfast: 8 * 60, lunch: 13 * 60 + 30, dinner: 20 * 60 + 30 },
  ownerId: null,
  activePersonId: null,
  sampleFamily: false,
};

/** One dose marked as taken. The key identifies visit, medicine, day and time slot. */
export interface DoseTaken {
  key: string;
  takenAt: number;
}

/** A plan waiting for the patient to confirm. Nothing is saved before that. */
export interface Draft {
  /** Fixed when recording starts, so switching person later cannot move it. */
  personId: string;
  plan: Plan;
  transcript: string;
  english: string;
  audio: Blob | null;
  photo: Blob | null;
  createdAt: number;
  sample: boolean;
}
