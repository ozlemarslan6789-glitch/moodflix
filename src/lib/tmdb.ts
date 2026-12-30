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
const TMDB_DISCOVER_MOVIE_URL = "https://api.themoviedb.org/3/discover/movie";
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
  overview: z.string().nullish(),
});

const tmdbSearchResponseSchema = z.object({
  results: z.array(tmdbMovieHitSchema),
  total_pages: z.number().int().nonnegative().optional(),
});

const tmdbMovieDetailSchema = z.object({
  id: movieIdSchema,
  title: z.string().default(""),
  original_title: z.string().default(""),
  release_date: z.string().nullish(),
  poster_path: z.string().nullish(),
  overview: z.string().nullish(),
  runtime: z.number().int().nonnegative().nullish(),
  tagline: z.string().nullish(),
  vote_average: z.number().nonnegative().nullish(),
  genres: z.array(z.object({ id: z.number(), name: z.string() })).default([]),
  credits: z
    .object({
      cast: z
        .array(z.object({ name: z.string(), order: z.number().optional() }))
        .default([]),
      crew: z
        .array(z.object({ name: z.string(), job: z.string().optional() }))
        .default([]),
    })
    .optional(),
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
  director?: string | null;
  cast?: string[];
  tagline?: string | null;
  voteAverage?: number | null;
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
  url.searchParams.set("append_to_response", "credits");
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

  const director =
    data.credits?.crew.find((member) => member.job === "Director")?.name.trim() || null;
  const cast =
    data.credits?.cast
      .slice()
      .sort((a, b) => (a.order ?? 999) - (b.order ?? 999))
      .slice(0, 6)
      .map((member) => member.name.trim())
      .filter(Boolean) ?? [];

  return {
    id: data.id,
    title: displayTitle,
    originalTitle: data.original_title.trim() || displayTitle,
    year: parseReleaseYear(data.release_date),
    posterUrl: buildTmdbPosterUrl(data.poster_path),
    overview: data.overview?.trim() || null,
    runtime: data.runtime && data.runtime > 0 ? data.runtime : null,
    genres: data.genres.map((genre) => genre.name.trim()).filter(Boolean),
    director,
    cast,
    tagline: data.tagline?.trim() || null,
    voteAverage:
      data.vote_average && data.vote_average > 0
        ? Math.round(data.vote_average * 10) / 10
        : null,
  };
}

const MOOD_GENRE_RULES: ReadonlyArray<{ genreId: number; pattern: RegExp }> = [
  { genreId: 10752, pattern: /(?<!\p{L})(?:savaş|savas|asker|cephe|ordu|muharebe)/u },
  { genreId: 27, pattern: /(?<!\p{L})(?:korku|ürpert|urpert|hayalet|canavar|kabus|zombi|vampir)/u },
  { genreId: 878, pattern: /(?<!\p{L})(?:bilim\s*kurgu|uzay|gelecek|yapay\s*zeka|distopya|sci-fi)/u },
  { genreId: 16, pattern: /(?<!\p{L})(?:animasyon|çizgi|cizgi|anime|masal|nostalji)/u },
  { genreId: 99, pattern: /(?<!\p{L})belgesel/u },
  { genreId: 10402, pattern: /(?<!\p{L})(?:müzik|muzik|müzikal|muzikal|konser)/u },
  { genreId: 36, pattern: /(?<!\p{L})(?:tarih|tarihi|dönem|donem|antik)/u },
  { genreId: 80, pattern: /(?<!\p{L})(?:suç|suc|mafya|gangster|soygun)/u },
  { genreId: 9648, pattern: /(?<!\p{L})(?:gizem|polisiye|dedektif|esrar|yağmur|yagmur)/u },
  { genreId: 10749, pattern: /(?<!\p{L})(?:aşk|ask|romantik|sevgi|flört|flort)/u },
  { genreId: 35, pattern: /(?<!\p{L})(?:komedi|eğlen|eglen|gülmek|gulmek|kahkaha|neşe|nese|hafif|kafamı\s*dağıt|kafami\s*dagit|keyif)/u },
  { genreId: 28, pattern: /(?<!\p{L})(?:aksiyon|dövüş|dovus|adrenalin|hızlı|hizli)/u },
  { genreId: 12, pattern: /(?<!\p{L})(?:macera|yolculuk|keşif|kesif)/u },
  { genreId: 14, pattern: /(?<!\p{L})(?:fantastik|büyü|buyu|ejderha|masalsı|masalsi)/u },
  { genreId: 10751, pattern: /(?<!\p{L})(?:aile|çocuk|cocuk|sıcak|sicak|içimi\s*ısıt|icimi\s*isit|umut|iyi\s*hisset)/u },
  { genreId: 53, pattern: /(?<!\p{L})(?:gerilim|heyecan|sürükle|surukle|psikolojik)/u },
  { genreId: 18, pattern: /(?<!\p{L})(?:hüzün|huzun|mutsuz|ağla|agla|dram|duygusal|yalnız|yalniz|melankoli)/u },
];

const DISCOVER_SORT_OPTIONS = ["popularity.desc", "vote_average.desc", "revenue.desc"] as const;

function extractMatchedGenreIds(mood: string): number[] {
  const normalized = mood.toLocaleLowerCase("tr-TR");
  const matched: number[] = [];
  for (const rule of MOOD_GENRE_RULES) {
    if (rule.pattern.test(normalized)) {
      matched.push(rule.genreId);
    }
  }
  return matched.slice(0, 2);
}

function summarizeOverview(overview: string | null | undefined): string {
  const cleaned = overview?.replace(/\s+/g, " ").trim();
  if (!cleaned) {
    return "TMDB kataloğundan ruh haline uygun olarak seçildi.";
  }
  if (cleaned.length <= 200) return cleaned;
  const cut = cleaned.slice(0, 197);
  const lastSpace = cut.lastIndexOf(" ");
  return `${(lastSpace > 80 ? cut.slice(0, lastSpace) : cut).trim()}...`;
}

async function fetchTmdbDiscoverPage(
  genreIds: readonly number[],
  page: number,
  sortBy: string
): Promise<{ results: TmdbMovieHit[]; totalPages: number }> {
  const url = new URL(TMDB_DISCOVER_MOVIE_URL);
  url.searchParams.set("include_adult", "false");
  url.searchParams.set("include_video", "false");
  url.searchParams.set("language", "tr-TR");
  url.searchParams.set("sort_by", sortBy);
  url.searchParams.set("vote_count.gte", "150");
  url.searchParams.set("vote_average.gte", "6.2");
  url.searchParams.set("page", String(page));
  if (genreIds.length > 0) {
    url.searchParams.set("with_genres", genreIds.join(","));
  }
  if (
    !genreIds.includes(10749) &&
    (genreIds.includes(10752) || genreIds.includes(27) || genreIds.includes(28))
  ) {
    url.searchParams.set("without_genres", "10749");
  }

  const headers = applyTmdbAuth(url);
  const response = await fetch(url.toString(), {
    method: "GET",
    headers,
    signal: AbortSignal.timeout(TMDB_TIMEOUT_MS),
    cache: "no-store",
  }).catch((error: unknown) => {
    logServerError(error, "tmdb/discover-fetch");
    throw new ApiError(502, ERROR_MESSAGES.UPSTREAM);
  });

  if (!response.ok) {
    logServerError(`TMDB discover HTTP ${response.status}`, "tmdb/discover-http");
    throw new ApiError(502, ERROR_MESSAGES.UPSTREAM);
  }

  const rawPayload: unknown = await response.json().catch(() => null);
  const parsed = tmdbSearchResponseSchema.safeParse(rawPayload);
  if (!parsed.success) {
    logServerError(parsed.error, "tmdb/discover-parse");
    throw new ApiError(502, ERROR_MESSAGES.UPSTREAM);
  }

  return {
    results: parsed.data.results,
    totalPages: parsed.data.total_pages ?? 1,
  };
}

export async function discoverMoviesByMood(
  mood: string,
  excludeTitles: readonly string[] = [],
  limit = 5
): Promise<VerifiedMovie[]> {
  const genreIds = extractMatchedGenreIds(mood);
  const excludedSet = new Set(excludeTitles.map((t) => t.toLocaleLowerCase("tr-TR").trim()));
  const sortBy = DISCOVER_SORT_OPTIONS[Math.floor(Math.random() * DISCOVER_SORT_OPTIONS.length)];
  const randomPage = Math.floor(Math.random() * 10) + 1;

  let { results } = await fetchTmdbDiscoverPage(genreIds, randomPage, sortBy);
  if (results.length < limit) {
    const fallback = await fetchTmdbDiscoverPage(genreIds, 1, "popularity.desc");
    results = fallback.results;
  }
  if (results.length < limit && genreIds.length > 1) {
    const singleGenreFallback = await fetchTmdbDiscoverPage([genreIds[0]], 1, "popularity.desc");
    results = singleGenreFallback.results;
  }

  const shuffled = [...results];
  for (let i = shuffled.length - 1; i > 0; i -= 1) {
    const j = Math.floor(Math.random() * (i + 1));
    [shuffled[i], shuffled[j]] = [shuffled[j], shuffled[i]];
  }

  const verifiedList: VerifiedMovie[] = [];
  const seenIds = new Set<number>();

  for (const hit of shuffled) {
    const title = hit.title.trim() || hit.original_title.trim();
    const year = parseReleaseYear(hit.release_date);
    const posterUrl = buildTmdbPosterUrl(hit.poster_path);
    if (!title || year === null || !posterUrl) continue;
    if (seenIds.has(hit.id)) continue;
    if (excludedSet.has(title.toLocaleLowerCase("tr-TR"))) continue;

    const validated = verifiedMovieSchema.safeParse({
      id: hit.id,
      title,
      year,
      posterUrl,
      reason: summarizeOverview(hit.overview),
    });
    if (!validated.success) continue;

    seenIds.add(hit.id);
    verifiedList.push(validated.data);
    if (verifiedList.length >= limit) break;
  }

  return verifiedList;
}
