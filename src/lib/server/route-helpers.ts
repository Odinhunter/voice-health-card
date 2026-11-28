import "server-only";
import { readSarvamKey } from "./config";
import { guard } from "./guard";
import { apiError, TooLargeError } from "./http";
import { SarvamError } from "./sarvam";

/**
 * Shared wrapper for the routes that call Sarvam: checks the key, the origin,
 * the rate limits and the daily budget, and turns every failure into a short,
 * generic error code.
 */
export async function withSarvam(
  request: Request,
  cost: number,
  handler: (key: string) => Promise<Response>,
): Promise<Response> {
  const key = readSarvamKey();
  if (!key) return apiError("key_not_set");

  const verdict = guard.check(request, cost);
  if (!verdict.ok) return apiError(verdict.reason, verdict.reason === "rate_limited" ? { "Retry-After": "60" } : {});

  try {
    return await handler(key);
  } catch (err) {
    if (err instanceof TooLargeError) return apiError("too_large");
    if (err instanceof SarvamError) {
      if (err.kind === "timeout") return apiError("timeout");
      if (err.kind === "quota") return apiError("upstream_quota");
      return apiError("upstream_error");
    }
    console.error("[api] unexpected error", err instanceof Error ? err.name : "unknown");
    return apiError("upstream_error");
  }
}
