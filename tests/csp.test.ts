import { describe, expect, it } from "vitest";
import { buildCsp } from "@/lib/csp";

describe("buildCsp", () => {
  const prod = buildCsp("abc123", false);

  it("only allows scripts from our origin or with the request nonce", () => {
    expect(prod).toContain("script-src 'self' 'nonce-abc123' 'strict-dynamic'");
    expect(prod).not.toContain("unsafe-eval");
    expect(prod).not.toContain("unsafe-inline");
  });

  it("blocks framing, plugins and outside connections", () => {
    expect(prod).toContain("frame-ancestors 'none'");
    expect(prod).toContain("object-src 'none'");
    expect(prod).toContain("connect-src 'self'");
  });

  it("relaxes only what React dev tooling needs in development", () => {
    const dev = buildCsp("abc123", true);
    expect(dev).toContain("'unsafe-eval'");
  });
});
