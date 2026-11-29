import "server-only";
import { readSarvamKey } from "./config";
import { guard } from "./guard";
import { apiError, TooLargeError } from "./http";
import { SarvamError } from "./sarvam";

/**
 * Shared wrapper for the routes that call Sarvam. In order: the key is set,
 * the body is read and validated (size, type, shape), and only then the
 * origin, rate limits and daily budget are checked. A malformed request is
 * turned away before it can use up any of the budget. Every failure becomes a
 * short, generic error code.
 */
export async function withSarvam<T>(
  request: Request,
  cost: number,
  parse: () => Promise<T | null>,
  run: (key: string, input: T) => Promise<Response>,
): Promise<Response> {
  const key = readSarvamKey();
  if (!key) return apiError("key_not_set");

  try {
    const input = await parse();
    if (input === null) return apiError("bad_request");

    const verdict = guard.check(request, cost);
    if (!verdict.ok) return apiError(verdict.reason, verdict.reason === "rate_limited" ? { "Retry-After": "60" } : {});

    return await run(key, input);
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
