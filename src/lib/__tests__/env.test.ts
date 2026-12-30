import { describe, expect, it } from "vitest";
import { parseEnv } from "@/lib/env";

const makeEnv = (vars: Record<string, string>): NodeJS.ProcessEnv =>
  ({ NODE_ENV: "test", ...vars }) as unknown as NodeJS.ProcessEnv;

describe("env", () => {
  it("parses valid minimal environment with defaults", () => {
    const parsed = parseEnv(makeEnv({ TMDB_API_KEY: "  tmdb-secret-123  " }));

    expect(parsed.TMDB_API_KEY).toBe("tmdb-secret-123");
    expect(parsed.GEMINI_MODEL_RECOMMEND).toBe("gemini-2.5-flash");
    expect(parsed.GEMINI_MODEL_CHAT).toBe("gemini-2.5-flash");
    expect(parsed.ANTHROPIC_MODEL_RECOMMEND).toBe("claude-haiku-4-5-20251001");
    expect(parsed.RATE_LIMIT_PER_MIN).toBe(10);
    expect(Object.isFrozen(parsed)).toBe(true);
  });

  it("throws when TMDB_API_KEY is missing or blank", () => {
    expect(() => parseEnv(makeEnv({}))).toThrow(/TMDB_API_KEY/);
    expect(() => parseEnv(makeEnv({ TMDB_API_KEY: "   " }))).toThrow(/TMDB_API_KEY/);
  });

  it("rejects leaked secrets with NEXT_PUBLIC_ prefix", () => {
    expect(() =>
      parseEnv(
        makeEnv({
          TMDB_API_KEY: "valid-key",
          NEXT_PUBLIC_GEMINI_API_KEY: "leaked",
        })
      )
    ).toThrow(/NEXT_PUBLIC_GEMINI_API_KEY/);

    expect(() =>
      parseEnv(
        makeEnv({
          TMDB_API_KEY: "valid-key",
          NEXT_PUBLIC_TMDB_TOKEN: "leaked",
        })
      )
    ).toThrow(/NEXT_PUBLIC_TMDB_TOKEN/);
  });

  it("validates RATE_LIMIT_PER_MIN numeric bounds", () => {
    expect(
      parseEnv(makeEnv({ TMDB_API_KEY: "k", RATE_LIMIT_PER_MIN: "25" })).RATE_LIMIT_PER_MIN
    ).toBe(25);

    expect(() => parseEnv(makeEnv({ TMDB_API_KEY: "k", RATE_LIMIT_PER_MIN: "0" }))).toThrow();
    expect(() => parseEnv(makeEnv({ TMDB_API_KEY: "k", RATE_LIMIT_PER_MIN: "1001" }))).toThrow();
    expect(() => parseEnv(makeEnv({ TMDB_API_KEY: "k", RATE_LIMIT_PER_MIN: "abc" }))).toThrow();
  });
});
