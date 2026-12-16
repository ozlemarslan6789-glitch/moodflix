import { createErrorResponse, handleApiError } from "@/lib/errors";
import { assertRateLimit, buildRateLimitHeaders } from "@/lib/ratelimit";

// Phase 3: Mood-based movie recommendations with TMDB verification.
export async function POST(request: Request) {
  try {
    const rateLimit = assertRateLimit(request);
    return createErrorResponse(
      501,
      "Öneri servisi henüz aktif değil.",
      buildRateLimitHeaders(rateLimit)
    );
  } catch (error) {
    return handleApiError(error, "api/recommend");
  }
}
