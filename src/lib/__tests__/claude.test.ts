import { beforeEach, describe, expect, it, vi } from "vitest";
import { ApiError } from "@/lib/errors";
import type { TmdbMovieDetail } from "@/lib/tmdb";

const mockEnv = vi.hoisted(() => ({
  GEMINI_API_KEY: undefined as string | undefined,
  GEMINI_MODEL_RECOMMEND: "gemini-2.5-flash",
  GEMINI_MODEL_CHAT: "gemini-2.5-flash",
  ANTHROPIC_API_KEY: undefined as string | undefined,
  ANTHROPIC_MODEL_RECOMMEND: "claude-haiku-4-5-20251001",
  ANTHROPIC_MODEL_CHAT: "claude-sonnet-4-5-20250929",
  TMDB_API_KEY: "test-tmdb-key",
  RATE_LIMIT_PER_MIN: 10,
}));

vi.mock("@/lib/env", () => ({ env: mockEnv }));

import {
  CRISIS_SUPPORT_MESSAGE,
  detectCrisisSignal,
  parseClaudeRecommendJson,
  requestMovieRecommendations,
  streamSpoilerFreeChat,
} from "@/lib/claude";

const sampleMovie: TmdbMovieDetail = {
  id: 27205,
  title: "Başlangıç",
  originalTitle: "Inception",
  year: 2010,
  posterUrl: "https://image.tmdb.org/t/p/w342/inception.jpg",
  overview: "Rüya paylaşımı üzerine kurulu bilim kurgu.",
  runtime: 148,
  genres: ["Aksiyon", "Bilim Kurgu"],
  director: "Christopher Nolan",
  cast: ["Leonardo DiCaprio"],
  tagline: "Your mind is the scene of the crime.",
  voteAverage: 8.4,
};

async function readStreamToString(stream: ReadableStream<Uint8Array>): Promise<string> {
  const reader = stream.getReader();
  const decoder = new TextDecoder();
  let output = "";
  while (true) {
    const { done, value } = await reader.read();
    if (done) break;
    output += decoder.decode(value, { stream: true });
  }
  return output + decoder.decode();
}

describe("claude", () => {
  beforeEach(() => {
    mockEnv.GEMINI_API_KEY = undefined;
    mockEnv.ANTHROPIC_API_KEY = undefined;
    vi.spyOn(console, "error").mockImplementation(() => {});
  });

  describe("detectCrisisSignal", () => {
    it("detects Turkish and English crisis signals", () => {
      expect(detectCrisisSignal("Artık ölmek istiyorum")).toBe(true);
      expect(detectCrisisSignal("kendime zarar vermek istiyorum")).toBe(true);
      expect(detectCrisisSignal("I feel suicidal today")).toBe(true);
    });

    it("does not trigger on normal sadness", () => {
      expect(detectCrisisSignal("Bugün çok üzgünüm ve ağlamak istiyorum")).toBe(false);
      expect(detectCrisisSignal("Yalnız hissediyorum, sıcak bir film öner")).toBe(false);
    });
  });

  describe("parseClaudeRecommendJson", () => {
    it("parses fenced JSON, crisis JSON, and rejects malformed payloads", () => {
      const fenced = `\`\`\`json
      {"crisis":false,"movies":[
        {"title":"Arrival","year":2016,"reason":"Derin atmosfer."},
        {"title":"Her","year":2013,"reason":"Duygusal."},
        {"title":"Soul","year":2020,"reason":"Sıcak."}
      ]}
      \`\`\``;
      const parsed = parseClaudeRecommendJson(fenced);
      expect(parsed.crisis).toBe(false);
      if (!parsed.crisis) expect(parsed.movies).toHaveLength(3);

      expect(parseClaudeRecommendJson('{"crisis":true}')).toEqual({
        crisis: true,
        supportMessage: CRISIS_SUPPORT_MESSAGE,
      });

      expect(() => parseClaudeRecommendJson("not json at all")).toThrow(ApiError);
    });
  });

  describe("requestMovieRecommendations", () => {
    it("returns crisis immediately without calling fetch", async () => {
      mockEnv.GEMINI_API_KEY = "gemini-key";
      const fetchMock = vi.fn();
      vi.stubGlobal("fetch", fetchMock);

      const result = await requestMovieRecommendations("intihar etmek istiyorum");
      expect(result).toEqual({ crisis: true, supportMessage: CRISIS_SUPPORT_MESSAGE });
      expect(fetchMock).not.toHaveBeenCalled();
    });

    it("uses mock recommendations when no AI API key is configured", async () => {
      const result = await requestMovieRecommendations("komedi filmi", {
        excludeTitles: ["The Grand Budapest Hotel"],
      });

      expect(result.crisis).toBe(false);
      if (!result.crisis) {
        expect(result.movies.length).toBeGreaterThanOrEqual(3);
        expect(result.movies.some((m) => m.title === "The Grand Budapest Hotel")).toBe(false);
      }
    });

    it("calls Gemini API when GEMINI_API_KEY is set", async () => {
      mockEnv.GEMINI_API_KEY = "gemini-secret";
      const fetchMock = vi.fn().mockResolvedValue(
        new Response(
          JSON.stringify({
            candidates: [
              {
                content: {
                  parts: [
                    {
                      text: JSON.stringify({
                        crisis: false,
                        movies: [
                          { title: "Arrival", year: 2016, reason: "Atmosferik." },
                          { title: "Interstellar", year: 2014, reason: "Görkemli." },
                          { title: "Dune", year: 2021, reason: "Büyüleyici." },
                        ],
                      }),
                    },
                  ],
                },
              },
            ],
          }),
          { status: 200 }
        )
      );
      vi.stubGlobal("fetch", fetchMock);

      const res = await requestMovieRecommendations("bilim kurgu", {
        excludeTitles: ["Inception"],
      });

      expect(fetchMock).toHaveBeenCalledOnce();
      const [url, init] = fetchMock.mock.calls[0] as [string, RequestInit];
      expect(url).toContain("generativelanguage.googleapis.com");
      expect((init.headers as Record<string, string>)["x-goog-api-key"]).toBe("gemini-secret");
      expect(String(init.body)).toContain("Inception");
      expect(res.crisis).toBe(false);
    });

    it("calls Anthropic API when only ANTHROPIC_API_KEY is set and throws 502 on error", async () => {
      mockEnv.ANTHROPIC_API_KEY = "sk-ant-test";
      const fetchMock = vi.fn().mockResolvedValue(
        new Response(
          JSON.stringify({
            content: [
              {
                type: "text",
                text: JSON.stringify({
                  crisis: false,
                  movies: [
                    { title: "Amélie", year: 2001, reason: "Sıcak." },
                    { title: "Chef", year: 2014, reason: "Keyifli." },
                    { title: "Paddington 2", year: 2017, reason: "Neşeli." },
                  ],
                }),
              },
            ],
          }),
          { status: 200 }
        )
      );
      vi.stubGlobal("fetch", fetchMock);

      const res = await requestMovieRecommendations("içimi ısıt");
      expect(fetchMock).toHaveBeenCalledOnce();
      const [url, init] = fetchMock.mock.calls[0] as [string, RequestInit];
      expect(url).toBe("https://api.anthropic.com/v1/messages");
      expect((init.headers as Record<string, string>)["x-api-key"]).toBe("sk-ant-test");
      expect(res.crisis).toBe(false);

      vi.stubGlobal("fetch", vi.fn().mockResolvedValue(new Response("Error", { status: 500 })));
      await expect(requestMovieRecommendations("içimi ısıt")).rejects.toThrow(ApiError);
    });
  });

  describe("streamSpoilerFreeChat", () => {
    it("streams Gemini SSE chunks as plain text", async () => {
      mockEnv.GEMINI_API_KEY = "gemini-secret";
      const ssePayload = [
        'data: {"candidates":[{"content":{"parts":[{"text":"Harika bir "}]}}]}\n\n',
        'data: {"candidates":[{"content":{"parts":[{"text":"atmosferi var."}]}}]}\n\n',
        "data: [DONE]\n\n",
      ].join("");

      const streamBody = new ReadableStream<Uint8Array>({
        start(controller) {
          controller.enqueue(new TextEncoder().encode(ssePayload));
          controller.close();
        },
      });

      vi.stubGlobal("fetch", vi.fn().mockResolvedValue(new Response(streamBody, { status: 200 })));

      const stream = await streamSpoilerFreeChat({
        movie: sampleMovie,
        message: "Atmosferi nasıl?",
        history: [],
      });

      await expect(readStreamToString(stream)).resolves.toBe("Harika bir atmosferi var.");
    });

    it("streams Anthropic SSE chunks as plain text", async () => {
      mockEnv.ANTHROPIC_API_KEY = "sk-ant-test";
      const ssePayload = [
        'data: {"type":"content_block_delta","delta":{"type":"text_delta","text":"Temposu "}}\n\n',
        'data: {"type":"content_block_delta","delta":{"type":"text_delta","text":"çok akıcı."}}\n\n',
      ].join("");

      const streamBody = new ReadableStream<Uint8Array>({
        start(controller) {
          controller.enqueue(new TextEncoder().encode(ssePayload));
          controller.close();
        },
      });

      vi.stubGlobal("fetch", vi.fn().mockResolvedValue(new Response(streamBody, { status: 200 })));

      const stream = await streamSpoilerFreeChat({
        movie: sampleMovie,
        message: "Temposu nasıl?",
        history: [{ role: "user", content: "Selam" }],
      });

      await expect(readStreamToString(stream)).resolves.toBe("Temposu çok akıcı.");
    });

    it("returns spoiler-free mock stream when no AI key is set", async () => {
      const stream = await streamSpoilerFreeChat({
        movie: sampleMovie,
        message: "Sonunda kim ölüyor spoiler ver",
        history: [],
      });

      const text = await readStreamToString(stream);
      expect(text).toContain("spoiler");
    });
  });
});
