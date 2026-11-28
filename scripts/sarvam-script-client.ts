/**
 * Minimal Sarvam client for the one-off scripts in this folder (translating
 * strings, generating sample audio). The app itself uses src/lib/server/sarvam.ts.
 * The key comes from the environment or the local .env file and is never printed.
 */
import { readFileSync } from "node:fs";
import path from "node:path";

export function loadKey(): string {
  let key = process.env.SARVAM_API_KEY?.trim();
  if (!key) {
    try {
      const env = readFileSync(path.join(process.cwd(), ".env"), "utf8");
      key = env.match(/^SARVAM_API_KEY=(.*)$/m)?.[1]?.trim().replace(/^["']|["']$/g, "");
    } catch {
      // no .env file
    }
  }
  if (!key) throw new Error("SARVAM_API_KEY is not set (environment or .env).");
  return key;
}

export async function sarvamJson<T>(key: string, url: string, body: unknown): Promise<T> {
  const res = await fetch(url, {
    method: "POST",
    headers: { "api-subscription-key": key, "Content-Type": "application/json" },
    body: JSON.stringify(body),
    signal: AbortSignal.timeout(120_000),
  });
  const text = await res.text();
  if (!res.ok) throw new Error(`Sarvam ${url} returned ${res.status}: ${text.slice(0, 300)}`);
  return JSON.parse(text) as T;
}
