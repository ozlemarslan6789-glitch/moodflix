import { describe, expect, it, vi } from "vitest";
import { z } from "zod";
import {
  ApiError,
  ERROR_MESSAGES,
  handleApiError,
  parseRequestJson,
  redactSecrets,
} from "@/lib/errors";

describe("errors", () => {
  describe("redactSecrets", () => {
    it("redacts Anthropic keys, Bearer tokens, and query/header secrets", () => {
      const input =
        "Error with sk-ant-api03-secret12345 and Bearer eyJhbGciOiJIUzI1NiJ9.abc.def api_key=mysecret99";
      const result = redactSecrets(input);

      expect(result).not.toContain("sk-ant-api03-secret12345");
      expect(result).not.toContain("eyJhbGciOiJIUzI1NiJ9");
      expect(result).not.toContain("mysecret99");
      expect(result).toContain("[REDACTED]");
    });

    it("redacts runtime env secrets if present in message", () => {
      vi.stubEnv("TMDB_API_KEY", "super-secret-tmdb-9876");
      const result = redactSecrets("Request failed for super-secret-tmdb-9876");
      expect(result).toBe("Request failed for [REDACTED]");
      vi.unstubAllEnvs();
    });
  });

  describe("parseRequestJson", () => {
    const schema = z.object({ name: z.string().min(1, "Ad zorunludur.") });

    it("parses and validates valid JSON request", async () => {
      const req = new Request("http://localhost/api/test", {
        method: "POST",
        body: JSON.stringify({ name: "MoodFlix" }),
      });

      const data = await parseRequestJson(req, schema);
      expect(data).toEqual({ name: "MoodFlix" });
    });

    it("throws 413 when content-length or body exceeds maxBytes", async () => {
      const oversizedHeaderReq = new Request("http://localhost/api/test", {
        method: "POST",
        headers: { "content-length": "5000" },
        body: JSON.stringify({ name: "ok" }),
      });

      await expect(parseRequestJson(oversizedHeaderReq, schema, 100)).rejects.toMatchObject({
        status: 413,
        publicMessage: ERROR_MESSAGES.PAYLOAD_TOO_LARGE,
      });

      const oversizedBodyReq = new Request("http://localhost/api/test", {
        method: "POST",
        body: JSON.stringify({ name: "a".repeat(200) }),
      });

      await expect(parseRequestJson(oversizedBodyReq, schema, 100)).rejects.toMatchObject({
        status: 413,
        publicMessage: ERROR_MESSAGES.PAYLOAD_TOO_LARGE,
      });
    });

    it("throws 400 on empty body, malformed JSON, or schema error", async () => {
      const emptyReq = new Request("http://localhost/api/test", { method: "POST", body: "   " });
      await expect(parseRequestJson(emptyReq, schema)).rejects.toMatchObject({
        status: 400,
        publicMessage: ERROR_MESSAGES.INVALID_JSON,
      });

      const badJsonReq = new Request("http://localhost/api/test", {
        method: "POST",
        body: "{bad json",
      });
      await expect(parseRequestJson(badJsonReq, schema)).rejects.toMatchObject({
        status: 400,
        publicMessage: ERROR_MESSAGES.INVALID_JSON,
      });

      const invalidSchemaReq = new Request("http://localhost/api/test", {
        method: "POST",
        body: JSON.stringify({ name: "" }),
      });
      await expect(parseRequestJson(invalidSchemaReq, schema)).rejects.toMatchObject({
        status: 400,
        publicMessage: "Ad zorunludur.",
      });
    });
  });

  describe("handleApiError", () => {
    it("returns ApiError status, message, and headers", async () => {
      const err = new ApiError(429, "Çok fazla istek", { "Retry-After": "30" });
      const res = handleApiError(err, "test");

      expect(res.status).toBe(429);
      expect(res.headers.get("Retry-After")).toBe("30");
      expect(res.headers.get("Cache-Control")).toBe("no-store");
      await expect(res.json()).resolves.toEqual({ error: "Çok fazla istek" });
    });

    it("masks unexpected errors as 500 internal error", async () => {
      const consoleSpy = vi.spyOn(console, "error").mockImplementation(() => {});
      const res = handleApiError(new Error("DB connection failed"), "test/db");

      expect(res.status).toBe(500);
      await expect(res.json()).resolves.toEqual({ error: ERROR_MESSAGES.INTERNAL });
      expect(consoleSpy).toHaveBeenCalledOnce();
    });
  });
});
