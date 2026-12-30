import { z } from "zod";
import { env } from "@/lib/env";
import { ApiError, ERROR_MESSAGES, logServerError } from "@/lib/errors";
import {
  MAX_MOVIE_YEAR,
  MIN_MOVIE_YEAR,
  movieIdSchema,
  verifiedMovieSchema,
  type RecommendationItem,
  type VerifiedMovie,
} from "@/lib/schemas";

if (typeof window !== "undefined") {
  throw new Error(
    "Güvenlik hatası: TMDB istemcisi (src/lib/tmdb.ts) istemci tarafında kullanılamaz."
  );
}

const TMDB_SEARCH_MOVIE_URL = "https://api.themoviedb.org/3/search/movie";
const TMDB_MOVIE_DETAIL_URL = "https://api.themoviedb.org/3/movie";
const TMDB_IMAGE_BASE_URL = "https://image.tmdb.org/t/p";
const TMDB_TIMEOUT_MS = 10_000;
export const TMDB_POSTER_SIZE = "w342";
export const TMDB_REVALIDATE_SECONDS = 86_400;
const SAFE_POSTER_PATH_PATTERN = /^\/[A-Za-z0-9._-]+$/;

const tmdbMovieHitSchema = z.object({
  id: movieIdSchema,
  title: z.string().default(""),
  original_title: z.string().default(""),
  release_date: z.string().nullish(),
  poster_path: z.string().nullish(),
});

const tmdbSearchResponseSchema = z.object({
  results: z.array(tmdbMovieHitSchema),
});

const tmdbMovieDetailSchema = z.object({
  id: movieIdSchema,
  title: z.string().default(""),
  original_title: z.string().default(""),
  release_date: z.string().nullish(),
  poster_path: z.string().nullish(),
  overview: z.string().nullish(),
  runtime: z.number().int().nonnegative().nullish(),
  genres: z.array(z.object({ id: z.number(), name: z.string() })).default([]),
});

type TmdbMovieHit = z.infer<typeof tmdbMovieHitSchema>;

export interface TmdbMovieMatch {
  id: number;
  title: string;
  originalTitle: string;
  year: number;
  posterUrl: string | null;
}

export interface TmdbMovieDetail {
  id: number;
  title: string;
  originalTitle: string;
  year: number | null;
  posterUrl: string | null;
  overview: string | null;
  runtime: number | null;
  genres: string[];
}

export function buildTmdbPosterUrl(posterPath: string | null | undefined): string | null {
  const trimmed = posterPath?.trim();
  if (!trimmed) return null;
  const normalized = trimmed.startsWith("/") ? trimmed : `/${trimmed}`;
  return SAFE_POSTER_PATH_PATTERN.test(normalized)
    ? `${TMDB_IMAGE_BASE_URL}/${TMDB_POSTER_SIZE}${normalized}`
    : null;
}

function normalizeTitle(value: string): string {
  return value
    .toLocaleLowerCase("tr-TR")
    .normalize("NFKD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[^\p{L}\p{N}]+/gu, " ")
    .trim();
}

function parseReleaseYear(releaseDate: string | null | undefined): number | null {
  const year = Number(/^(\d{4})/.exec(releaseDate?.trim() ?? "")?.[1]);
  return Number.isInteger(year) && year >= MIN_MOVIE_YEAR && year <= MAX_MOVIE_YEAR ? year : null;
}

function scoreTitleMatch(query: string, title: string, originalTitle: string): number {
  if (!query) return 0;
  const candidates = [normalizeTitle(title), normalizeTitle(originalTitle)].filter(Boolean);
  if (candidates.includes(query)) return 100;
  if (query.length >= 3 && candidates.some((c) => c.includes(query) || query.includes(c))) {
    return 40;
  }
  return 0;
}

function applyTmdbAuth(url: URL): Record<string, string> {
  const rawKey = env.TMDB_API_KEY.trim();
  const token = rawKey.replace(/^Bearer\s+/i, "").trim();
  if (token.startsWith("eyJ") || token.split(".").length === 3) {
    return { accept: "application/json", authorization: `Bearer ${token}` };
  }
  url.searchParams.set("api_key", rawKey);
  return { accept: "application/json" };
}

async function fetchTmdbSearchHits(query: string, year?: number): Promise<TmdbMovieHit[]> {
  const url = new URL(TMDB_SEARCH_MOVIE_URL);
  url.searchParams.set("query", query);
  url.searchParams.set("include_adult", "false");
  url.searchParams.set("language", "tr-TR");
  if (year !== undefined) url.searchParams.set("year", String(year));
  const headers = applyTmdbAuth(url);

  const response = await fetch(url.toString(), {
    method: "GET",
    headers,
    signal: AbortSignal.timeout(TMDB_TIMEOUT_MS),
    next: { revalidate: TMDB_REVALIDATE_SECONDS },
  }).catch((error: unknown) => {
    logServerError(error, "tmdb/fetch");
    throw new ApiError(502, ERROR_MESSAGES.UPSTREAM);
  });

  if (!response.ok) {
    logServerError(`TMDB HTTP ${response.status}`, "tmdb/http");
    throw new ApiError(502, ERROR_MESSAGES.UPSTREAM);
  }

  const rawPayload: unknown = await response.json().catch(() => null);
  const parsed = tmdbSearchResponseSchema.safeParse(rawPayload);
  if (!parsed.success) {
    logServerError(parsed.error, "tmdb/parse");
    throw new ApiError(502, ERROR_MESSAGES.UPSTREAM);
  }
  return parsed.data.results;
}

function pickBestMovieMatch(
  hits: readonly TmdbMovieHit[],
  queryTitle: string,
  targetYear: number
): TmdbMovieMatch | null {
  const normalizedQuery = normalizeTitle(queryTitle);
  let bestMatch: TmdbMovieMatch | null = null;
  let bestScore = Number.NEGATIVE_INFINITY;

  for (const [index, hit] of hits.entries()) {
    const hitYear = parseReleaseYear(hit.release_date);
    if (hitYear === null || Math.abs(hitYear - targetYear) > 1) continue;
    const displayTitle = hit.title.trim() || hit.original_title.trim();
    if (!displayTitle) continue;

    const posterUrl = buildTmdbPosterUrl(hit.poster_path);
    const score =
      scoreTitleMatch(normalizedQuery, hit.title, hit.original_title) +
      (hitYear === targetYear ? 30 : 0) +
      (posterUrl ? 10 : 0) -
      index;

    if (score > bestScore) {
      bestScore = score;
      bestMatch = {
        id: hit.id,
        title: displayTitle,
        originalTitle: hit.original_title.trim() || displayTitle,
        year: hitYear,
        posterUrl,
      };
    }
  }
  return bestMatch;
}

export async function searchMovieByTitleAndYear(
  title: string,
  year: number
): Promise<TmdbMovieMatch | null> {
  const trimmed = title.trim();
  if (!trimmed || !Number.isInteger(year) || year < MIN_MOVIE_YEAR || year > MAX_MOVIE_YEAR) {
    return null;
  }
  const direct = pickBestMovieMatch(await fetchTmdbSearchHits(trimmed, year), trimmed, year);
  if (direct) return direct;
  return pickBestMovieMatch(await fetchTmdbSearchHits(trimmed), trimmed, year);
}

export async function verifyMovieRecommendation(
  item: RecommendationItem
): Promise<VerifiedMovie | null> {
  const match = await searchMovieByTitleAndYear(item.title, item.year);
  if (!match) return null;
  const verified = verifiedMovieSchema.safeParse({
    id: match.id,
    title: match.title,
    year: match.year,
    posterUrl: match.posterUrl,
    reason: item.reason,
  });
  return verified.success ? verified.data : null;
}

export async function getMovieById(id: number): Promise<TmdbMovieDetail | null> {
  if (!Number.isInteger(id) || id <= 0) {
    return null;
  }

  const url = new URL(`${TMDB_MOVIE_DETAIL_URL}/${id}`);
  url.searchParams.set("language", "tr-TR");
  const headers = applyTmdbAuth(url);

  const response = await fetch(url.toString(), {
    method: "GET",
    headers,
    signal: AbortSignal.timeout(TMDB_TIMEOUT_MS),
    next: { revalidate: TMDB_REVALIDATE_SECONDS },
  }).catch((error: unknown) => {
    logServerError(error, "tmdb/detail-fetch");
    throw new ApiError(502, ERROR_MESSAGES.UPSTREAM);
  });

  if (response.status === 404) {
    return null;
  }

  if (!response.ok) {
    logServerError(`TMDB detail HTTP ${response.status}`, "tmdb/detail-http");
    throw new ApiError(502, ERROR_MESSAGES.UPSTREAM);
  }

  const rawPayload: unknown = await response.json().catch(() => null);
  const parsed = tmdbMovieDetailSchema.safeParse(rawPayload);
  if (!parsed.success) {
    logServerError(parsed.error, "tmdb/detail-parse");
    throw new ApiError(502, ERROR_MESSAGES.UPSTREAM);
  }

  const data = parsed.data;
  const displayTitle = data.title.trim() || data.original_title.trim();
  if (!displayTitle) return null;

  return {
    id: data.id,
    title: displayTitle,
    originalTitle: data.original_title.trim() || displayTitle,
    year: parseReleaseYear(data.release_date),
    posterUrl: buildTmdbPosterUrl(data.poster_path),
    overview: data.overview?.trim() || null,
    runtime: data.runtime && data.runtime > 0 ? data.runtime : null,
    genres: data.genres.map((genre) => genre.name.trim()).filter(Boolean),
  };
}
