import "server-only";

/**
 * Protects the paid Sarvam key from abuse:
 *  - only same-origin browser requests are accepted (no other site can call us)
 *  - a per-minute cap per client and overall
 *  - a daily cap on the number of Sarvam calls, after which live features
 *    pause until the next day (UTC)
 * Counters live in memory, which is right for a single small server.
 */

export type GuardResult = { ok: true } | { ok: false; reason: "forbidden" | "rate_limited" | "budget_exhausted" };

type Window = { count: number; resetAt: number };

function intFromEnv(name: string, fallback: number, env: Readonly<Record<string, string | undefined>>): number {
  const value = Number.parseInt(env[name] ?? "", 10);
  return Number.isFinite(value) && value > 0 ? value : fallback;
}

export function createGuard(env: Readonly<Record<string, string | undefined>> = process.env, now: () => number = Date.now) {
  const perClientPerMinute = intFromEnv("RATE_LIMIT_PER_MINUTE", 20, env);
  const globalPerMinute = intFromEnv("GLOBAL_RATE_LIMIT_PER_MINUTE", 60, env);
  const dailyCalls = intFromEnv("DAILY_SARVAM_CALL_LIMIT", 300, env);

  const clients = new Map<string, Window>();
  let global: Window = { count: 0, resetAt: 0 };
  let day = { key: "", used: 0 };

  function hit(w: Window, limit: number, t: number): Window | null {
    const current = t >= w.resetAt ? { count: 0, resetAt: t + 60_000 } : w;
    if (current.count >= limit) return null;
    return { count: current.count + 1, resetAt: current.resetAt };
  }

  return {
    /**
     * Call once per incoming request. `cost` is how many Sarvam calls the
     * request will make.
     */
    check(request: Request, cost: number): GuardResult {
      // Browsers send Sec-Fetch-Site on every request and pages cannot fake it.
      const site = request.headers.get("sec-fetch-site");
      if (site && site !== "same-origin" && site !== "none") return { ok: false, reason: "forbidden" };

      const t = now();
      const todayKey = new Date(t).toISOString().slice(0, 10);
      if (day.key !== todayKey) day = { key: todayKey, used: 0 };
      if (day.used + cost > dailyCalls) return { ok: false, reason: "budget_exhausted" };

      // The forwarded address can be spoofed, so the global cap is the real backstop.
      const client = request.headers.get("x-forwarded-for")?.split(",")[0]?.trim() || "local";
      const nextClient = hit(clients.get(client) ?? { count: 0, resetAt: 0 }, perClientPerMinute, t);
      const nextGlobal = hit(global, globalPerMinute, t);
      if (!nextClient || !nextGlobal) return { ok: false, reason: "rate_limited" };

      clients.set(client, nextClient);
      global = nextGlobal;
      day.used += cost;
      if (clients.size > 10_000) clients.clear(); // bound memory
      return { ok: true };
    },
    usage() {
      return { day: day.key, used: day.used, limit: dailyCalls };
    },
  };
}

// One guard for the whole server process.
export const guard = createGuard();
