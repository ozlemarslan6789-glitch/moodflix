import { createErrorResponse, handleApiError } from "@/lib/errors";
import { assertRateLimit, buildRateLimitHeaders } from "@/lib/ratelimit";

// Phase 5: Streaming spoiler-free movie chat endpoint.
export async function POST(request: Request) {
  try {
    const rateLimit = assertRateLimit(request);
    return createErrorResponse(
      501,
      "Sohbet servisi henüz aktif değil.",
      buildRateLimitHeaders(rateLimit)
    );
  } catch (error) {
    return handleApiError(error, "api/chat");
  }
}
