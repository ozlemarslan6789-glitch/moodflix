import {
  CRISIS_SUPPORT_MESSAGE,
  detectCrisisSignal,
  requestMovieRecommendations,
} from "@/lib/claude";
import { env } from "@/lib/env";
import {
  ApiError,
  ERROR_MESSAGES,
  handleApiError,
  logServerError,
  parseRequestJson,
} from "@/lib/errors";
import { assertRateLimit, buildRateLimitHeaders } from "@/lib/ratelimit";
import {
  MAX_RECOMMENDATIONS,
  MIN_RECOMMENDATIONS,
  recommendRequestSchema,
  type RecommendationItem,
  type VerifiedMovie,
} from "@/lib/schemas";
import { discoverMoviesByMood, verifyMovieRecommendation } from "@/lib/tmdb";

const RECOMMEND_MAX_BODY_BYTES = 4_096;

async function verifyRecommendationsBatch(
  items: readonly RecommendationItem[],
  existing: readonly VerifiedMovie[] = []
): Promise<VerifiedMovie[]> {
  const results = await Promise.all(items.map((item) => verifyMovieRecommendation(item)));
  const seenIds = new Set(existing.map((movie) => movie.id));
  const merged = [...existing];

  for (const movie of results) {
    if (!movie || seenIds.has(movie.id)) continue;
    seenIds.add(movie.id);
    merged.push(movie);
    if (merged.length >= MAX_RECOMMENDATIONS) break;
  }

  return merged;
}

export async function POST(request: Request): Promise<Response> {
  try {
    const rateLimit = assertRateLimit(request, { limit: env.RATE_LIMIT_PER_MIN });
    const { mood, excludeTitles: requestedExcludeTitles } = await parseRequestJson(
      request,
      recommendRequestSchema,
      RECOMMEND_MAX_BODY_BYTES
    );

    const headers = {
      "Cache-Control": "no-store",
      ...buildRateLimitHeaders(rateLimit),
    };

    if (detectCrisisSignal(mood)) {
      return Response.json(
        {
          crisis: true,
          supportMessage: CRISIS_SUPPORT_MESSAGE,
          movies: [],
        },
        { status: 200, headers }
      );
    }

    if (!env.GEMINI_API_KEY && !env.ANTHROPIC_API_KEY) {
      const discovered = await discoverMoviesByMood(
        mood,
        requestedExcludeTitles,
        MAX_RECOMMENDATIONS
      );
      if (discovered.length >= MIN_RECOMMENDATIONS) {
        return Response.json({ movies: discovered }, { status: 200, headers });
      }
    }

    const recommendation = await requestMovieRecommendations(mood, {
      excludeTitles: requestedExcludeTitles,
    });
    if (recommendation.crisis) {
      return Response.json(
        {
          crisis: true,
          supportMessage: recommendation.supportMessage,
          movies: [],
        },
        { status: 200, headers }
      );
    }

    let verifiedMovies = await verifyRecommendationsBatch(recommendation.movies);

    if (verifiedMovies.length < MIN_RECOMMENDATIONS) {
      const excludeTitles = Array.from(
        new Set([
          ...(requestedExcludeTitles ?? []),
          ...recommendation.movies.map((movie) => movie.title),
          ...verifiedMovies.map((movie) => movie.title),
        ])
      );
      const retryRecommendation = await requestMovieRecommendations(mood, { excludeTitles });
      if (retryRecommendation.crisis) {
        return Response.json(
          {
            crisis: true,
            supportMessage: retryRecommendation.supportMessage,
            movies: [],
          },
          { status: 200, headers }
        );
      }
      verifiedMovies = await verifyRecommendationsBatch(retryRecommendation.movies, verifiedMovies);
    }

    if (verifiedMovies.length < MIN_RECOMMENDATIONS) {
      logServerError(
        `Yetersiz doğrulanmış film sayısı: ${verifiedMovies.length}`,
        "api/recommend/verify"
      );
      throw new ApiError(502, ERROR_MESSAGES.UPSTREAM);
    }

    return Response.json({ movies: verifiedMovies }, { status: 200, headers });
  } catch (error) {
    return handleApiError(error, "api/recommend");
  }
}
