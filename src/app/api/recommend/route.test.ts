import { beforeEach, describe, expect, it, vi } from "vitest";
import { resetRateLimitStore } from "@/lib/ratelimit";

const mockEnv = vi.hoisted(() => ({
  GEMINI_API_KEY: "gemini-key" as string | undefined,
  ANTHROPIC_API_KEY: undefined as string | undefined,
  TMDB_API_KEY: "tmdb-key",
  RATE_LIMIT_PER_MIN: 10,
}));

const mockClaude = vi.hoisted(() => ({
  CRISIS_SUPPORT_MESSAGE: "Kriz destek mesajı",
  detectCrisisSignal: vi.fn((input: string) => input.includes("intihar")),
  requestMovieRecommendations: vi.fn(),
}));

const mockTmdb = vi.hoisted(() => ({
  discoverMoviesByMood: vi.fn(),
  verifyMovieRecommendation: vi.fn(),
}));

vi.mock("@/lib/env", () => ({ env: mockEnv }));
vi.mock("@/lib/claude", () => mockClaude);
vi.mock("@/lib/tmdb", () => mockTmdb);

import { POST } from "@/app/api/recommend/route";

function makeRequest(body: unknown, ip = "10.0.0.1"): Request {
  return new Request("http://localhost/api/recommend", {
    method: "POST",
    headers: { "content-type": "application/json", "x-real-ip": ip },
    body: typeof body === "string" ? body : JSON.stringify(body),
  });
}

describe("POST /api/recommend", () => {
  beforeEach(() => {
    resetRateLimitStore();
    mockEnv.GEMINI_API_KEY = "gemini-key";
    mockEnv.ANTHROPIC_API_KEY = undefined;
    mockEnv.RATE_LIMIT_PER_MIN = 10;
    vi.spyOn(console, "error").mockImplementation(() => {});
  });

  it("returns 400 for invalid body", async () => {
    const res = await POST(makeRequest({ mood: "   " }));
    expect(res.status).toBe(400);
  });

  it("returns 429 when rate limit is exceeded", async () => {
    mockEnv.RATE_LIMIT_PER_MIN = 1;
    mockClaude.requestMovieRecommendations.mockResolvedValue({
      crisis: false,
      movies: [
        { title: "A", year: 2020, reason: "r" },
        { title: "B", year: 2021, reason: "r" },
        { title: "C", year: 2022, reason: "r" },
      ],
    });
    mockTmdb.verifyMovieRecommendation.mockImplementation(async (item) => ({
      id: item.year,
      title: item.title,
      year: item.year,
      posterUrl: "https://image.tmdb.org/t/p/w342/a.jpg",
      reason: item.reason,
    }));

    const first = await POST(makeRequest({ mood: "komedi" }, "1.2.3.4"));
    const second = await POST(makeRequest({ mood: "komedi" }, "1.2.3.4"));

    expect(first.status).toBe(200);
    expect(second.status).toBe(429);
    expect(second.headers.get("Retry-After")).toBeTruthy();
  });

  it("returns crisis response without calling AI or TMDB", async () => {
    const res = await POST(makeRequest({ mood: "intihar düşünüyorum" }));
    expect(res.status).toBe(200);
    await expect(res.json()).resolves.toEqual({
      crisis: true,
      supportMessage: "Kriz destek mesajı",
      movies: [],
    });
    expect(mockClaude.requestMovieRecommendations).not.toHaveBeenCalled();
    expect(mockTmdb.verifyMovieRecommendation).not.toHaveBeenCalled();
  });

  it("uses TMDB discover directly when no AI keys are configured", async () => {
    mockEnv.GEMINI_API_KEY = undefined;
    mockEnv.ANTHROPIC_API_KEY = undefined;
    const discovered = [1, 2, 3, 4, 5].map((id) => ({
      id,
      title: `Movie ${id}`,
      year: 2020,
      posterUrl: `https://image.tmdb.org/t/p/w342/${id}.jpg`,
      reason: "Harika",
    }));
    mockTmdb.discoverMoviesByMood.mockResolvedValue(discovered);

    const res = await POST(makeRequest({ mood: "uzay" }));
    expect(res.status).toBe(200);
    await expect(res.json()).resolves.toEqual({ movies: discovered });
    expect(mockClaude.requestMovieRecommendations).not.toHaveBeenCalled();
  });

  it("retries AI recommendation if fewer than 3 movies verify on TMDB and returns 502 if still insufficient", async () => {
    mockClaude.requestMovieRecommendations
      .mockResolvedValueOnce({
        crisis: false,
        movies: [
          { title: "Valid 1", year: 2020, reason: "r1" },
          { title: "Fake 1", year: 2020, reason: "r2" },
          { title: "Fake 2", year: 2020, reason: "r3" },
        ],
      })
      .mockResolvedValueOnce({
        crisis: false,
        movies: [
          { title: "Valid 2", year: 2021, reason: "r4" },
          { title: "Valid 3", year: 2022, reason: "r5" },
          { title: "Fake 3", year: 2020, reason: "r6" },
        ],
      });

    mockTmdb.verifyMovieRecommendation.mockImplementation(async (item) =>
      item.title.startsWith("Valid")
        ? {
            id: item.year + item.title.length,
            title: item.title,
            year: item.year,
            posterUrl: "https://image.tmdb.org/t/p/w342/v.jpg",
            reason: item.reason,
          }
        : null
    );

    const okRes = await POST(makeRequest({ mood: "gerilim" }));
    expect(okRes.status).toBe(200);
    const body = (await okRes.json()) as { movies: unknown[] };
    expect(body.movies).toHaveLength(3);
    expect(mockClaude.requestMovieRecommendations).toHaveBeenCalledTimes(2);

    mockClaude.requestMovieRecommendations.mockResolvedValue({
      crisis: false,
      movies: [
        { title: "Fake A", year: 2020, reason: "r" },
        { title: "Fake B", year: 2020, reason: "r" },
        { title: "Fake C", year: 2020, reason: "r" },
      ],
    });
    const failRes = await POST(makeRequest({ mood: "gerilim" }));
    expect(failRes.status).toBe(502);
  });
});
