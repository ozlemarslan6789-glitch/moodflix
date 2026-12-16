import type { z } from "zod";

if (typeof window !== "undefined") {
  throw new Error(
    "Güvenlik hatası: Sunucu hata yardımcısı (src/lib/errors.ts) istemci tarafında kullanılamaz."
  );
}

export const DEFAULT_MAX_BODY_BYTES = 16_384;
const MAX_LOG_MESSAGE_LENGTH = 300;

export const ERROR_MESSAGES = Object.freeze({
  INTERNAL: "Sunucuda beklenmeyen bir hata oluştu. Lütfen daha sonra tekrar deneyin.",
  BAD_REQUEST: "Geçersiz istek verisi gönderildi.",
  INVALID_JSON: "İstek gövdesi geçerli bir JSON formatında değil.",
  PAYLOAD_TOO_LARGE: "İstek boyutu izin verilen sınırı aşıyor.",
  RATE_LIMITED: "Çok fazla istek gönderdiniz. Lütfen biraz bekleyip tekrar deneyin.",
  UPSTREAM: "Harici servis şu anda yanıt vermiyor. Lütfen biraz sonra tekrar deneyin.",
});

export interface ErrorResponseBody {
  error: string;
}

export class ApiError extends Error {
  public readonly status: number;
  public readonly publicMessage: string;
  public readonly headers: Record<string, string> | undefined;

  constructor(status: number, publicMessage: string, headers?: Record<string, string>) {
    super(publicMessage);
    this.name = "ApiError";
    this.status = status;
    this.publicMessage = publicMessage;
    this.headers = headers;
  }
}

export function redactSecrets(input: string): string {
  let sanitized = input
    .replace(/sk-ant-[A-Za-z0-9_-]+/g, "[REDACTED]")
    .replace(/Bearer\s+[^\s"']+/gi, "Bearer [REDACTED]")
    .replace(/(api[_-]?key|token|secret|authorization)\s*([:=])\s*[^\s&"']+/gi, "$1$2[REDACTED]");

  const runtimeSecrets = [process.env.ANTHROPIC_API_KEY, process.env.TMDB_API_KEY];
  for (const secret of runtimeSecrets) {
    const trimmed = secret?.trim();
    if (trimmed && trimmed.length >= 4) {
      sanitized = sanitized.split(trimmed).join("[REDACTED]");
    }
  }

  return sanitized.slice(0, MAX_LOG_MESSAGE_LENGTH);
}

export function logServerError(error: unknown, context = "api"): void {
  const rawSummary =
    error instanceof Error
      ? `${error.name}: ${error.message}`
      : typeof error === "string"
        ? error
        : "Bilinmeyen sunucu hatası";

  console.error(`[${context}] ${redactSecrets(rawSummary)}`);
}

export function createErrorResponse(
  status: number,
  publicMessage: string,
  headers?: Record<string, string>
): Response {
  return Response.json({ error: publicMessage } satisfies ErrorResponseBody, {
    status,
    headers: {
      "Cache-Control": "no-store",
      ...headers,
    },
  });
}

export function handleApiError(error: unknown, context = "api"): Response {
  if (error instanceof ApiError) {
    return createErrorResponse(error.status, error.publicMessage, error.headers);
  }

  logServerError(error, context);
  return createErrorResponse(500, ERROR_MESSAGES.INTERNAL);
}

export async function parseRequestJson<T>(
  request: Request,
  schema: z.ZodType<T>,
  maxBytes = DEFAULT_MAX_BODY_BYTES
): Promise<T> {
  const contentLengthHeader = request.headers.get("content-length");
  if (contentLengthHeader !== null) {
    const declaredLength = Number(contentLengthHeader);
    if (Number.isFinite(declaredLength) && declaredLength > maxBytes) {
      throw new ApiError(413, ERROR_MESSAGES.PAYLOAD_TOO_LARGE);
    }
  }

  const rawBody = await request.text();
  if (Buffer.byteLength(rawBody, "utf8") > maxBytes) {
    throw new ApiError(413, ERROR_MESSAGES.PAYLOAD_TOO_LARGE);
  }

  if (rawBody.trim().length === 0) {
    throw new ApiError(400, ERROR_MESSAGES.INVALID_JSON);
  }

  let parsedJson: unknown;
  try {
    parsedJson = JSON.parse(rawBody);
  } catch {
    throw new ApiError(400, ERROR_MESSAGES.INVALID_JSON);
  }

  const validation = schema.safeParse(parsedJson);
  if (!validation.success) {
    const message = validation.error.issues[0]?.message ?? ERROR_MESSAGES.BAD_REQUEST;
    throw new ApiError(400, message);
  }

  return validation.data;
}
