import "server-only";
import { VOICES, type LanguageCode } from "@/lib/languages";

/**
 * The only place the app talks to Sarvam. Every call has a timeout, and errors
 * are reduced to a small set of kinds so nothing from Sarvam's response body
 * (or the key) ever reaches the browser or the logs.
 */

const BASE = "https://api.sarvam.ai";

export type SarvamErrorKind = "unauthorized" | "quota" | "rate" | "bad_request" | "upstream" | "timeout";

export class SarvamError extends Error {
  constructor(public readonly kind: SarvamErrorKind, public readonly status: number) {
    super(`Sarvam request failed: ${kind} (${status})`);
  }
}

function kindFor(status: number): SarvamErrorKind {
  if (status === 401 || status === 403) return "unauthorized";
  if (status === 402) return "quota";
  if (status === 429) return "rate";
  if (status >= 400 && status < 500) return "bad_request";
  return "upstream";
}

async function post(key: string, path: string, body: BodyInit, contentType: string | null, timeoutMs: number) {
  const headers: Record<string, string> = { "api-subscription-key": key };
  if (contentType) headers["Content-Type"] = contentType;
  let res: Response;
  try {
    res = await fetch(`${BASE}${path}`, { method: "POST", headers, body, signal: AbortSignal.timeout(timeoutMs) });
  } catch (err) {
    if (err instanceof DOMException && (err.name === "TimeoutError" || err.name === "AbortError")) {
      throw new SarvamError("timeout", 0);
    }
    throw new SarvamError("upstream", 0);
  }
  if (!res.ok) {
    // Drain the body without keeping it: it may echo patient speech.
    await res.body?.cancel().catch(() => undefined);
    console.warn(`[sarvam] ${path} -> ${res.status}`);
    throw new SarvamError(kindFor(res.status), res.status);
  }
  return res;
}

export type Transcript = { transcript: string; languageCode: string | null; languageProbability: number | null };

export async function transcribe(key: string, wav: Uint8Array, mode: "codemix" | "translate"): Promise<Transcript> {
  const form = new FormData();
  form.append("file", new Blob([wav as Uint8Array<ArrayBuffer>], { type: "audio/wav" }), "speech.wav");
  form.append("model", "saaras:v4");
  form.append("mode", mode);
  const res = await post(key, "/speech-to-text", form, null, 30_000);
  const json = (await res.json()) as Record<string, unknown>;
  return {
    transcript: typeof json.transcript === "string" ? json.transcript.trim() : "",
    languageCode: typeof json.language_code === "string" ? json.language_code : null,
    languageProbability: typeof json.language_probability === "number" ? json.language_probability : null,
  };
}

/** Returns MP3 bytes. */
export async function speak(key: string, text: string, language: LanguageCode): Promise<Uint8Array> {
  const voice = VOICES[language];
  const res = await post(
    key,
    "/text-to-speech",
    JSON.stringify({
      text,
      language_code: language,
      model: voice.model,
      speaker: voice.speaker,
      output_audio_codec: "mp3",
      speech_sample_rate: 24000,
      pace: 0.9, // a little slower for older listeners
    }),
    "application/json",
    30_000,
  );
  const json = (await res.json()) as { audios?: unknown };
  const first = Array.isArray(json.audios) ? json.audios[0] : undefined;
  if (typeof first !== "string") throw new SarvamError("upstream", 200);
  return new Uint8Array(Buffer.from(first, "base64"));
}

type ChatMessage = { role: "system" | "user"; content: string };

/** Chat completion constrained to a JSON schema. Returns the parsed JSON (unvalidated). */
export async function chatJson(
  key: string,
  messages: ChatMessage[],
  schemaName: string,
  schema: Record<string, unknown>,
  maxTokens = 3000,
): Promise<unknown> {
  const res = await post(
    key,
    "/v1/chat/completions",
    JSON.stringify({
      model: "sarvam-105b",
      messages,
      max_tokens: maxTokens,
      temperature: 0,
      reasoning_effort: null,
      response_format: { type: "json_schema", json_schema: { name: schemaName, strict: true, schema } },
    }),
    "application/json",
    45_000,
  );
  const json = (await res.json()) as { choices?: Array<{ message?: { content?: unknown }; finish_reason?: unknown }> };
  const choice = json.choices?.[0];
  const content = choice?.message?.content;
  if (choice?.finish_reason !== "stop" || typeof content !== "string") throw new SarvamError("upstream", 200);
  try {
    return JSON.parse(content);
  } catch {
    throw new SarvamError("upstream", 200);
  }
}

/**
 * Asks a vision model hosted by Sarvam about a JPEG image and returns the text
 * answer. Uses gemma4, which read real prescriptions most reliably in our tests
 * (28 Nov 2026) and never invented a medicine.
 */
export async function askAboutImage(key: string, jpeg: Uint8Array, prompt: string): Promise<string> {
  const res = await post(
    key,
    "/v2/chat/completions",
    JSON.stringify({
      model: "gemma4",
      max_tokens: 3000,
      temperature: 0.1,
      messages: [
        {
          role: "user",
          content: [
            { type: "text", text: prompt },
            { type: "image_url", image_url: { url: `data:image/jpeg;base64,${Buffer.from(jpeg).toString("base64")}` } },
          ],
        },
      ],
    }),
    "application/json",
    60_000,
  );
  const json = (await res.json()) as { choices?: Array<{ message?: { content?: unknown } }> };
  const content = json.choices?.[0]?.message?.content;
  if (typeof content !== "string") throw new SarvamError("upstream", 200);
  return content;
}
