import { beforeEach, describe, expect, it } from "vitest";
import { ApiError } from "@/lib/errors";
import {
  assertRateLimit,
  buildRateLimitHeaders,
  checkRateLimit,
  getClientIp,
  resetRateLimitStore,
} from "@/lib/ratelimit";

describe("ratelimit", () => {
  beforeEach(() => {
    resetRateLimitStore();
  });

  describe("getClientIp", () => {
    it("extracts first IP from x-forwarded-for and strips ::ffff: / port", () => {
      const req = new Request("http://localhost/api/test", {
        headers: { "x-forwarded-for": "::ffff:192.168.1.10:54321, 10.0.0.1" },
      });
      expect(getClientIp(req)).toBe("192.168.1.10");
    });

    it("falls back to x-real-ip and returns unknown for invalid values", () => {
      const realIpReq = new Request("http://localhost/api/test", {
        headers: { "x-real-ip": "2001:db8::1" },
      });
      expect(getClientIp(realIpReq)).toBe("2001:db8::1");

      const invalidReq = new Request("http://localhost/api/test", {
        headers: { "x-forwarded-for": "not-an-ip!" },
      });
      expect(getClientIp(invalidReq)).toBe("unknown");
    });
  });

  describe("checkRateLimit & assertRateLimit", () => {
    it("allows requests within limit and blocks once exceeded until window expires", () => {
      const t0 = 1_000_000;
      const first = checkRateLimit("10.0.0.1", { limit: 2, windowMs: 60_000, now: t0 });
      const second = checkRateLimit("10.0.0.1", { limit: 2, windowMs: 60_000, now: t0 + 1_000 });
      const blocked = checkRateLimit("10.0.0.1", { limit: 2, windowMs: 60_000, now: t0 + 2_000 });

      expect(first).toMatchObject({ allowed: true, remaining: 1 });
      expect(second).toMatchObject({ allowed: true, remaining: 0 });
      expect(blocked).toMatchObject({ allowed: false, remaining: 0, retryAfterSeconds: 58 });

      const headers = buildRateLimitHeaders(blocked);
      expect(headers["Retry-After"]).toBe("58");
      expect(headers["X-RateLimit-Remaining"]).toBe("0");

      const afterFirstExpires = checkRateLimit("10.0.0.1", {
        limit: 2,
        windowMs: 60_000,
        now: t0 + 60_001,
      });
      expect(afterFirstExpires).toMatchObject({ allowed: true, remaining: 0 });

      const afterWindow = checkRateLimit("10.0.0.1", {
        limit: 2,
        windowMs: 60_000,
        now: t0 + 120_002,
      });
      expect(afterWindow).toMatchObject({ allowed: true, remaining: 1 });
    });

    it("throws ApiError 429 when assertRateLimit is exceeded", () => {
      const req = new Request("http://localhost/api/test", {
        headers: { "x-real-ip": "127.0.0.1" },
      });

      assertRateLimit(req, { limit: 1, now: 5000 });
      expect(() => assertRateLimit(req, { limit: 1, now: 5100 })).toThrow(ApiError);
    });
  });
});
