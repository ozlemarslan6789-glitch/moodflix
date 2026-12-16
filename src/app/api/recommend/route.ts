import { requestMovieRecommendations } from "@/lib/claude";
import { env } from "@/lib/env";
import { handleApiError, parseRequestJson } from "@/lib/errors";
import { assertRateLimit, buildRateLimitHeaders } from "@/lib/ratelimit";
import { recommendRequestSchema } from "@/lib/schemas";

const RECOMMEND_MAX_BODY_BYTES = 4_096;

export async function POST(request: Request): Promise<Response> {
  try {
    const rateLimit = assertRateLimit(request, { limit: env.RATE_LIMIT_PER_MIN });
    const { mood } = await parseRequestJson(
      request,
      recommendRequestSchema,
      RECOMMEND_MAX_BODY_BYTES
    );

    const recommendation = await requestMovieRecommendations(mood);
    const headers = {
      "Cache-Control": "no-store",
      ...buildRateLimitHeaders(rateLimit),
    };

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

    return Response.json({ movies: recommendation.movies }, { status: 200, headers });
  } catch (error) {
    return handleApiError(error, "api/recommend");
  }
}
