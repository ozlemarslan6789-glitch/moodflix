import { describe, expect, it } from "vitest";
import {
  MAX_CHAT_HISTORY_ITEMS,
  MAX_CHAT_MESSAGE_LENGTH,
  MAX_MOOD_LENGTH,
  MAX_MOVIE_YEAR,
  MIN_MOVIE_YEAR,
} from "@/lib/constants";
import {
  chatRequestSchema,
  moodSchema,
  movieIdSchema,
  recommendationListSchema,
  recommendRequestSchema,
  recommendResponseSchema,
} from "@/lib/schemas";

describe("schemas", () => {
  describe("moodSchema & recommendRequestSchema", () => {
    it("trims valid mood and accepts optional excludeTitles", () => {
      const parsed = recommendRequestSchema.parse({
        mood: "  yağmurlu bir akşamda gizemli bir film  ",
        excludeTitles: ["Zodiac", "Prisoners"],
      });

      expect(parsed.mood).toBe("yağmurlu bir akşamda gizemli bir film");
      expect(parsed.excludeTitles).toEqual(["Zodiac", "Prisoners"]);
    });

    it("rejects empty or whitespace-only mood", () => {
      expect(() => moodSchema.parse("   ")).toThrow();
      expect(() => moodSchema.parse("")).toThrow();
    });

    it("rejects mood exceeding MAX_MOOD_LENGTH", () => {
      const tooLong = "a".repeat(MAX_MOOD_LENGTH + 1);
      expect(() => moodSchema.parse(tooLong)).toThrow();
    });

    it("rejects more than 25 excludeTitles", () => {
      const excludeTitles = Array.from({ length: 26 }, (_, i) => `Film ${i + 1}`);
      expect(() =>
        recommendRequestSchema.parse({ mood: "komedi", excludeTitles })
      ).toThrow();
    });
  });

  describe("movieIdSchema & chatRequestSchema", () => {
    it("requires positive integer movieId", () => {
      expect(movieIdSchema.parse(550)).toBe(550);
      expect(() => movieIdSchema.parse(0)).toThrow();
      expect(() => movieIdSchema.parse(-10)).toThrow();
      expect(() => movieIdSchema.parse(12.5)).toThrow();
    });

    it("defaults history to empty array and validates roles", () => {
      const parsed = chatRequestSchema.parse({
        movieId: 27205,
        message: "  Filmin temposu nasıl?  ",
      });

      expect(parsed.message).toBe("Filmin temposu nasıl?");
      expect(parsed.history).toEqual([]);
    });

    it("rejects messages longer than MAX_CHAT_MESSAGE_LENGTH or history > MAX_CHAT_HISTORY_ITEMS", () => {
      expect(() =>
        chatRequestSchema.parse({
          movieId: 1,
          message: "x".repeat(MAX_CHAT_MESSAGE_LENGTH + 1),
        })
      ).toThrow();

      const tooManyHistory = Array.from({ length: MAX_CHAT_HISTORY_ITEMS + 1 }, () => ({
        role: "user" as const,
        content: "merhaba",
      }));
      expect(() =>
        chatRequestSchema.parse({
          movieId: 1,
          message: "merhaba",
          history: tooManyHistory,
        })
      ).toThrow();
    });
  });

  describe("recommendationListSchema & recommendResponseSchema", () => {
    const sampleItem = (i: number) => ({
      title: `Film ${i}`,
      year: 2020,
      reason: "Atmosferi çok güçlü.",
    });

    it("enforces between 3 and 5 recommendations and valid release year", () => {
      expect(() => recommendationListSchema.parse([sampleItem(1), sampleItem(2)])).toThrow();
      expect(
        recommendationListSchema.parse([sampleItem(1), sampleItem(2), sampleItem(3)])
      ).toHaveLength(3);
      expect(() =>
        recommendationListSchema.parse([
          sampleItem(1),
          sampleItem(2),
          sampleItem(3),
          { title: "Old", year: MIN_MOVIE_YEAR - 1, reason: "Eski" },
        ])
      ).toThrow();
      expect(() =>
        recommendationListSchema.parse([
          sampleItem(1),
          sampleItem(2),
          sampleItem(3),
          { title: "Future", year: MAX_MOVIE_YEAR + 1, reason: "Gelecek" },
        ])
      ).toThrow();
    });

    it("validates both normal movies response and crisis response", () => {
      const normal = recommendResponseSchema.parse({
        movies: [1, 2, 3].map((i) => ({
          ...sampleItem(i),
          id: i,
          posterUrl: `https://image.tmdb.org/t/p/w342/poster${i}.jpg`,
        })),
      });
      expect("movies" in normal && normal.movies).toHaveLength(3);

      const crisis = recommendResponseSchema.parse({
        crisis: true,
        supportMessage: "Destek hattı",
        movies: [],
      });
      expect(crisis.crisis).toBe(true);
    });
  });
});
