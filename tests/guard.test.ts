import { describe, expect, it } from "vitest";
import { createGuard } from "@/lib/server/guard";
import { readBody, TooLargeError } from "@/lib/server/http";

const req = (headers: Record<string, string> = {}) => new Request("http://localhost/api/x", { method: "POST", headers });

describe("guard", () => {
  it("rejects requests from other sites", () => {
    const g = createGuard({});
    expect(g.check(req({ "sec-fetch-site": "cross-site" }), 1)).toEqual({ ok: false, reason: "forbidden" });
    expect(g.check(req({ "sec-fetch-site": "same-site" }), 1)).toEqual({ ok: false, reason: "forbidden" });
    expect(g.check(req({ "sec-fetch-site": "same-origin" }), 1)).toEqual({ ok: true });
  });

  it("limits requests per minute and resets after a minute", () => {
    let t = 0;
    const g = createGuard({ RATE_LIMIT_PER_MINUTE: "2" }, () => t);
    expect(g.check(req(), 1).ok).toBe(true);
    expect(g.check(req(), 1).ok).toBe(true);
    expect(g.check(req(), 1)).toEqual({ ok: false, reason: "rate_limited" });
    t += 61_000;
    expect(g.check(req(), 1).ok).toBe(true);
  });

  it("stops at the daily Sarvam call budget", () => {
    const g = createGuard({ DAILY_SARVAM_CALL_LIMIT: "3", RATE_LIMIT_PER_MINUTE: "100" });
    expect(g.check(req(), 2).ok).toBe(true);
    expect(g.check(req(), 2)).toEqual({ ok: false, reason: "budget_exhausted" });
    expect(g.check(req(), 1).ok).toBe(true);
    expect(g.usage().used).toBe(3);
  });
});

describe("readBody", () => {
  it("stops reading once the limit is passed", async () => {
    const big = new Request("http://localhost/x", { method: "POST", body: new Uint8Array(2048) });
    await expect(readBody(big, 1024)).rejects.toBeInstanceOf(TooLargeError);
    const ok = new Request("http://localhost/x", { method: "POST", body: new Uint8Array(512) });
    expect((await readBody(ok, 1024)).length).toBe(512);
  });
});

describe("admit, then charge", () => {
  it("counts every request against the minute limit but charges the budget only when told", () => {
    const g = createGuard({ RATE_LIMIT_PER_MINUTE: "2", DAILY_SARVAM_CALL_LIMIT: "5" }, () => 1_000);
    const r = new Request("http://localhost/api/extract", { method: "POST", headers: { "sec-fetch-site": "same-origin" } });
    expect(g.admit(r, 1).ok).toBe(true); // a malformed request: admitted, never charged
    expect(g.usage().used).toBe(0);
    expect(g.admit(r, 1).ok).toBe(true);
    expect(g.charge(1).ok).toBe(true);
    expect(g.usage().used).toBe(1);
    expect(g.admit(r, 1)).toEqual({ ok: false, reason: "rate_limited" });
  });

  it("refuses another site before anything is read", () => {
    const g = createGuard({}, () => 1_000);
    const r = new Request("http://localhost/api/extract", { method: "POST", headers: { "sec-fetch-site": "cross-site" } });
    expect(g.admit(r, 1)).toEqual({ ok: false, reason: "forbidden" });
  });
});
