import { describe, expect, it } from "vitest";
import { isSarvamConfigured, readSarvamKey } from "@/lib/server/config";

const env = (value?: string) => ({ SARVAM_API_KEY: value });

describe("readSarvamKey", () => {
  it("treats a missing or empty key as not set", () => {
    expect(readSarvamKey(env())).toBeNull();
    expect(readSarvamKey(env(""))).toBeNull();
    expect(readSarvamKey(env("   "))).toBeNull();
  });

  it("treats placeholders and malformed values as not set", () => {
    expect(readSarvamKey(env("your-sarvam-api-key"))).toBeNull();
    expect(readSarvamKey(env("short"))).toBeNull();
    expect(readSarvamKey(env("a key with spaces in the middle"))).toBeNull();
  });

  it("accepts a plausible key and trims surrounding whitespace", () => {
    expect(readSarvamKey(env("  fake-test-key-0000000000  "))).toBe("fake-test-key-0000000000");
    expect(isSarvamConfigured(env("fake-test-key-0000000000"))).toBe(true);
  });
});
