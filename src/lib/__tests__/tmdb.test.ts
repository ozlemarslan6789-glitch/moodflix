import { beforeEach, describe, expect, it, vi } from "vitest";
import { ApiError } from "@/lib/errors";

const mockEnv = vi.hoisted(() => ({
  TMDB_API_KEY: "v3-tmdb-key",
  RATE_LIMIT_PER_MIN: 10,
}));

vi.mock("@/lib/env", () => ({ env: mockEnv }));

import {
  buildTmdbPosterUrl,
  discoverMoviesByMood,
  getMovieById,
  searchMovieByTitleAndYear,
  verifyMovieRecommendation,
} from "@/lib/tmdb";

describe("tmdb", () => {
  beforeEach(() => {
    mockEnv.TMDB_API_KEY = "v3-tmdb-key";
    vi.spyOn(console, "error").mockImplementation(() => {});
  });

  describe("buildTmdbPosterUrl", () => {
    it("builds w342 poster URL for valid paths and rejects unsafe/empty paths", () => {
      expect(buildTmdbPosterUrl("/abc123.jpg")).toBe(
        "https://image.tmdb.org/t/p/w342/abc123.jpg"
      );
      expect(buildTmdbPosterUrl("abc123.jpg")).toBe(
        "https://image.tmdb.org/t/p/w342/abc123.jpg"
      );
      expect(buildTmdbPosterUrl(null)).toBeNull();
      expect(buildTmdbPosterUrl("   ")).toBeNull();
      expect(buildTmdbPosterUrl("/../secret.jpg")).toBeNull();
      expect(buildTmdbPosterUrl("/abc.jpg?foo=1")).toBeNull();
    });
  });

  describe("searchMovieByTitleAndYear & verifyMovieRecommendation", () => {
    it("uses api_key query param for v3 key and picks best matching movie", async () => {
      const fetchMock = vi.fn().mockResolvedValue(
        new Response(
          JSON.stringify({
            results: [
              {
                id: 10,
                title: "Inception: Documentary",
                original_title: "Inception: Documentary",
                release_date: "2010-05-01",
                poster_path: null,
              },
              {
                id: 27205,
                title: "Başlangıç",
                original_title: "Inception",
                release_date: "2010-07-16",
                poster_path: "/poster.jpg",
              },
            ],
          }),
          { status: 200 }
        )
      );
      vi.stubGlobal("fetch", fetchMock);

      const verified = await verifyMovieRecommendation({
        title: "Inception",
        year: 2010,
        reason: "Zihin açıcı bilim kurgu.",
      });

      expect(fetchMock).toHaveBeenCalledOnce();
      const calledUrl = String(fetchMock.mock.calls[0]?.[0]);
      expect(calledUrl).toContain("api_key=v3-tmdb-key");
      expect(calledUrl).toContain("year=2010");

      expect(verified).toEqual({
        id: 27205,
        title: "Başlangıç",
        year: 2010,
        posterUrl: "https://image.tmdb.org/t/p/w342/poster.jpg",
        reason: "Zihin açıcı bilim kurgu.",
      });
    });

    it("uses Bearer authorization header for JWT TMDB token and falls back to yearless search", async () => {
      mockEnv.TMDB_API_KEY = "eyJhbGciOiJIUzI1NiJ9.payload.sig";
      const fetchMock = vi
        .fn()
        .mockResolvedValueOnce(new Response(JSON.stringify({ results: [] }), { status: 200 }))
        .mockResolvedValueOnce(
          new Response(
            JSON.stringify({
              results: [
                {
                  id: 550,
                  title: "Dövüş Kulübü",
                  original_title: "Fight Club",
                  release_date: "1999-10-15",
                  poster_path: "/fc.jpg",
                },
              ],
            }),
            { status: 200 }
          )
        );
      vi.stubGlobal("fetch", fetchMock);

      const match = await searchMovieByTitleAndYear("Fight Club", 2000);

      expect(fetchMock).toHaveBeenCalledTimes(2);
      const firstInit = fetchMock.mock.calls[0]?.[1] as RequestInit;
      expect((firstInit.headers as Record<string, string>).authorization).toBe(
        "Bearer eyJhbGciOiJIUzI1NiJ9.payload.sig"
      );
      expect(match?.id).toBe(550);
      expect(match?.year).toBe(1999);
    });

    it("throws ApiError 502 on TMDB HTTP error", async () => {
      vi.stubGlobal(
        "fetch",
        vi.fn().mockResolvedValue(new Response("Upstream error", { status: 503 }))
      );

      await expect(searchMovieByTitleAndYear("Arrival", 2016)).rejects.toThrow(ApiError);
    });
  });

  describe("getMovieById", () => {
    it("returns null on 404 and formats movie details on 200", async () => {
      vi.stubGlobal("fetch", vi.fn().mockResolvedValue(new Response(null, { status: 404 })));
      await expect(getMovieById(999999)).resolves.toBeNull();

      vi.stubGlobal(
        "fetch",
        vi.fn().mockResolvedValue(
          new Response(
            JSON.stringify({
              id: 157336,
              title: "Yıldızlararası",
              original_title: "Interstellar",
              release_date: "2014-11-05",
              poster_path: "/interstellar.jpg",
              overview: "Uzay yolculuğu.",
              runtime: 169,
              tagline: "Mankind was born on Earth.",
              vote_average: 8.44,
              genres: [{ id: 878, name: "Bilim Kurgu" }],
              credits: {
                crew: [{ name: "Christopher Nolan", job: "Director" }],
                cast: [
                  { name: "Anne Hathaway", order: 1 },
                  { name: "Matthew McConaughey", order: 0 },
                ],
              },
            }),
            { status: 200 }
          )
        )
      );

      const detail = await getMovieById(157336);
      expect(detail).toEqual({
        id: 157336,
        title: "Yıldızlararası",
        originalTitle: "Interstellar",
        year: 2014,
        posterUrl: "https://image.tmdb.org/t/p/w342/interstellar.jpg",
        overview: "Uzay yolculuğu.",
        runtime: 169,
        genres: ["Bilim Kurgu"],
        director: "Christopher Nolan",
        cast: ["Matthew McConaughey", "Anne Hathaway"],
        tagline: "Mankind was born on Earth.",
        voteAverage: 8.4,
      });
    });
  });

  describe("discoverMoviesByMood", () => {
    it("discovers movies, filters out excluded/invalid hits, and respects limit", async () => {
      const hits = [
        {
          id: 1,
          title: "Excluded Movie",
          original_title: "Excluded Movie",
          release_date: "2020-01-01",
          poster_path: "/ex.jpg",
          overview: "Excluded",
        },
        {
          id: 2,
          title: "No Poster",
          original_title: "No Poster",
          release_date: "2020-01-01",
          poster_path: null,
          overview: "Missing poster",
        },
        ...[3, 4, 5, 6].map((id) => ({
          id,
          title: `Space Movie ${id}`,
          original_title: `Space Movie ${id}`,
          release_date: "2021-06-01",
          poster_path: `/p${id}.jpg`,
          overview: "Güzel bir uzay filmi.",
        })),
      ];

      const fetchMock = vi
        .fn()
        .mockImplementation(() =>
          Promise.resolve(new Response(JSON.stringify({ results: hits, total_pages: 3 }), { status: 200 }))
        );
      vi.stubGlobal("fetch", fetchMock);

      const result = await discoverMoviesByMood("uzay ve bilim kurgu", ["Excluded Movie"], 3);

      expect(result).toHaveLength(3);
      expect(result.every((m) => m.title !== "Excluded Movie" && m.title !== "No Poster")).toBe(
        true
      );
      const calledUrl = String(fetchMock.mock.calls[0]?.[0]);
      expect(calledUrl).toContain("with_genres=878");
    });
  });
});
