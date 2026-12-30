import { streamSpoilerFreeChat } from "@/lib/claude";
import { env } from "@/lib/env";
import { ApiError, handleApiError, parseRequestJson } from "@/lib/errors";
import { assertRateLimit, buildRateLimitHeaders } from "@/lib/ratelimit";
import { chatRequestSchema } from "@/lib/schemas";
import { getMovieById } from "@/lib/tmdb";

const CHAT_MAX_BODY_BYTES = 16_384;

export async function POST(request: Request): Promise<Response> {
  try {
    const rateLimit = assertRateLimit(request, { limit: env.RATE_LIMIT_PER_MIN });
    const rateHeaders = buildRateLimitHeaders(rateLimit);

    const { movieId, message, history } = await parseRequestJson(
      request,
      chatRequestSchema,
      CHAT_MAX_BODY_BYTES
    );

    const movie = await getMovieById(movieId);
    if (!movie) {
      throw new ApiError(404, "İstenen film bulunamadı.", rateHeaders);
    }

    const stream = await streamSpoilerFreeChat({
      movie,
      message,
      history,
      signal: request.signal,
    });

    return new Response(stream, {
      status: 200,
      headers: {
        "Content-Type": "text/plain; charset=utf-8",
        "Cache-Control": "no-store",
        "X-Content-Type-Options": "nosniff",
        ...rateHeaders,
      },
    });
  } catch (error) {
    return handleApiError(error, "api/chat");
  }
}
