import "server-only";

/**
 * Server-side settings, read from the environment at request time (not at
 * build time), so the same Docker image works with or without keys.
 * Importing this file from browser code fails the build ("server-only").
 */

// Sarvam keys are opaque strings. We only check that one looks plausible
// (printable, no spaces, sensible length), so an empty value, a placeholder or
// a pasted sentence is treated as "not set".
const KEY_PATTERN = /^[\x21-\x7E]{16,512}$/;
type SarvamEnv = Readonly<Record<string, string | undefined>>;

const PLACEHOLDERS = new Set(["your-sarvam-api-key", "changeme", "xxx"]);

export function readSarvamKey(env: SarvamEnv = process.env): string | null {
  const raw = env.SARVAM_API_KEY?.trim();
  if (!raw || PLACEHOLDERS.has(raw.toLowerCase()) || !KEY_PATTERN.test(raw)) {
    return null;
  }
  return raw;
}

export function isSarvamConfigured(env: SarvamEnv = process.env): boolean {
  return readSarvamKey(env) !== null;
}
