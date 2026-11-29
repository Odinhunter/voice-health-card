import "server-only";
import { readSarvamKey } from "./config";
import { guard } from "./guard";
import { apiError, TooLargeError } from "./http";
import { SarvamError } from "./sarvam";

/**
 * Shared wrapper for the routes that call Sarvam. In order: the key is set;
 * the origin and per-minute limits pass (every request counts, so junk cannot
 * flood the server, and nothing is read from another site); the body is read
 * and validated (size, type, shape); only then is today's budget charged. A
 * malformed request never uses up the budget. Every failure becomes a short,
 * generic error code.
 */
export async function withSarvam<T>(
  request: Request,
  cost: number,
  parse: () => Promise<T | null>,
  run: (key: string, input: T) => Promise<Response>,
): Promise<Response> {
  const key = readSarvamKey();
  if (!key) return apiError("key_not_set");

  const refuse = (reason: "forbidden" | "rate_limited" | "budget_exhausted") =>
    apiError(reason, reason === "rate_limited" ? { "Retry-After": "60" } : {});

  const admitted = guard.admit(request, cost);
  if (!admitted.ok) return refuse(admitted.reason);

  try {
    const input = await parse();
    if (input === null) return apiError("bad_request");

    const charged = guard.charge(cost);
    if (!charged.ok) return refuse(charged.reason);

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
