import { beforeEach, describe, expect, it, vi } from "vitest";
import { resetRateLimitStore } from "@/lib/ratelimit";

const mockEnv = vi.hoisted(() => ({
  RATE_LIMIT_PER_MIN: 10,
}));

const mockTmdb = vi.hoisted(() => ({
  getMovieById: vi.fn(),
}));

const mockClaude = vi.hoisted(() => ({
  streamSpoilerFreeChat: vi.fn(),
}));

vi.mock("@/lib/env", () => ({ env: mockEnv }));
vi.mock("@/lib/tmdb", () => mockTmdb);
vi.mock("@/lib/claude", () => mockClaude);

import { POST } from "@/app/api/chat/route";

function makeChatRequest(body: unknown, ip = "10.0.0.2"): Request {
  return new Request("http://localhost/api/chat", {
    method: "POST",
    headers: { "content-type": "application/json", "x-real-ip": ip },
    body: JSON.stringify(body),
  });
}

describe("POST /api/chat", () => {
  beforeEach(() => {
    resetRateLimitStore();
    mockEnv.RATE_LIMIT_PER_MIN = 10;
    vi.spyOn(console, "error").mockImplementation(() => {});
  });

  it("returns 400 for invalid payload", async () => {
    const res = await POST(makeChatRequest({ movieId: -1, message: "" }));
    expect(res.status).toBe(400);
  });

  it("returns 404 when movie is not found on TMDB", async () => {
    mockTmdb.getMovieById.mockResolvedValue(null);

    const res = await POST(makeChatRequest({ movieId: 999, message: "Nasıl bir film?" }));
    expect(res.status).toBe(404);
    await expect(res.json()).resolves.toEqual({ error: "İstenen film bulunamadı." });
  });

  it("returns 429 when rate limit is exceeded", async () => {
    mockEnv.RATE_LIMIT_PER_MIN = 1;
    mockTmdb.getMovieById.mockResolvedValue(null);

    await POST(makeChatRequest({ movieId: 1, message: "Merhaba" }, "9.9.9.9"));
    const blocked = await POST(makeChatRequest({ movieId: 1, message: "Merhaba" }, "9.9.9.9"));
    expect(blocked.status).toBe(429);
  });

  it("streams plain text response when movie exists", async () => {
    mockTmdb.getMovieById.mockResolvedValue({
      id: 27205,
      title: "Başlangıç",
      originalTitle: "Inception",
      year: 2010,
      posterUrl: null,
      overview: null,
      runtime: 148,
      genres: ["Bilim Kurgu"],
    });
    mockClaude.streamSpoilerFreeChat.mockResolvedValue(
      new ReadableStream({
        start(controller) {
          controller.enqueue(new TextEncoder().encode("Spoiler içermeyen yanıt."));
          controller.close();
        },
      })
    );

    const res = await POST(
      makeChatRequest({
        movieId: 27205,
        message: "Temposu nasıl?",
        history: [{ role: "user", content: "Selam" }],
      })
    );

    expect(res.status).toBe(200);
    expect(res.headers.get("Content-Type")).toBe("text/plain; charset=utf-8");
    expect(res.headers.get("X-Content-Type-Options")).toBe("nosniff");
    await expect(res.text()).resolves.toBe("Spoiler içermeyen yanıt.");
  });
});
