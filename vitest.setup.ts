import { afterEach, vi } from "vitest";

process.env.TMDB_API_KEY ||= "test-tmdb-api-key";
process.env.RATE_LIMIT_PER_MIN ||= "10";

afterEach(() => {
  vi.unstubAllGlobals();
});
