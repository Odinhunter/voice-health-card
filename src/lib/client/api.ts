import type { LanguageCode } from "@/lib/languages";
import { PlanSchema, type Plan } from "@/lib/plan";
import { cacheSpeech, getCachedSpeech } from "./db";

/** Calls to our own server. The browser never talks to Sarvam directly. */

export type ApiErrorCode =
  | "key_not_set"
  | "rate_limited"
  | "budget_exhausted"
  | "too_large"
  | "bad_request"
  | "timeout"
  | "offline"
  | "upstream_error";

export class ApiError extends Error {
  constructor(public readonly code: ApiErrorCode) {
    super(code);
  }
}

async function request(url: string, init: RequestInit): Promise<Response> {
  let res: Response;
  try {
    res = await fetch(url, { ...init, cache: "no-store", credentials: "same-origin" });
  } catch {
    throw new ApiError("offline");
  }
  if (!res.ok) {
    let code: ApiErrorCode = "upstream_error";
    try {
      const body = (await res.json()) as { error?: unknown };
      if (typeof body.error === "string") code = body.error as ApiErrorCode;
    } catch {
      // keep the generic code
    }
    throw new ApiError(code);
  }
  return res;
}

export async function fetchLiveAvailable(): Promise<boolean> {
  try {
    const res = await request("/api/status", { method: "GET" });
    const body = (await res.json()) as { sarvam?: unknown };
    return body.sarvam === true;
  } catch {
    return false;
  }
}

export interface TranscribeResult {
  transcript: string;
  english: string;
  languageProbability: number | null;
}

export async function transcribe(wav: Blob): Promise<TranscribeResult> {
  const res = await request("/api/transcribe", { method: "POST", headers: { "Content-Type": "audio/wav" }, body: wav });
  const body = (await res.json()) as Record<string, unknown>;
  return {
    transcript: typeof body.transcript === "string" ? body.transcript : "",
    english: typeof body.english === "string" ? body.english : "",
    languageProbability: typeof body.languageProbability === "number" ? body.languageProbability : null,
  };
}

export async function extract(input: { transcript: string; english: string; language: LanguageCode }) {
  const res = await request("/api/extract", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(input),
  });
  const body = (await res.json()) as { plan?: unknown; isConsultation?: unknown };
  const plan = PlanSchema.safeParse(body.plan);
  if (!plan.success) throw new ApiError("upstream_error");
  return { plan: plan.data as Plan, isConsultation: body.isConsultation === true };
}

/** Spoken audio for a sentence, cached on the device so repeats cost nothing. */
export async function speech(text: string, language: LanguageCode): Promise<Blob> {
  const key = `${language}|${text}`;
  const cached = await getCachedSpeech(key);
  if (cached) return cached;
  const res = await request("/api/speak", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ text, language }),
  });
  const blob = await res.blob();
  if (blob.type !== "audio/mpeg" || blob.size === 0) throw new ApiError("upstream_error");
  void cacheSpeech(key, blob);
  return blob;
}

export type Intent = "confirm" | "change" | "reject" | "unclear";

/** Interprets the patient's spoken answer to "Is this right?". */
export async function revise(input: { plan: Plan; reply: string; replyEnglish: string; language: LanguageCode }) {
  const res = await request("/api/revise", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(input),
  });
  const body = (await res.json()) as { intent?: unknown; plan?: unknown };
  const plan = PlanSchema.safeParse(body.plan);
  const intents: Intent[] = ["confirm", "change", "reject", "unclear"];
  if (!plan.success || !intents.includes(body.intent as Intent)) throw new ApiError("upstream_error");
  return { intent: body.intent as Intent, plan: plan.data as Plan };
}
