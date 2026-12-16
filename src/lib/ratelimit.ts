import { z } from "zod";
import { ApiError, createErrorResponse, ERROR_MESSAGES } from "@/lib/errors";

if (typeof window !== "undefined") {
  throw new Error(
    "Güvenlik hatası: Rate limit modülü (src/lib/ratelimit.ts) istemci tarafında kullanılamaz."
  );
}

export const DEFAULT_WINDOW_MS = 60_000;
const MAX_TRACKED_IPS = 10_000;
const MAX_IP_LENGTH = 64;
const SAFE_IP_PATTERN = /^[\da-f.:]+$/;
const IPV4_WITH_PORT_PATTERN = /^(\d{1,3}(?:\.\d{1,3}){3}):\d+$/;

const rateLimitPerMinSchema = z.coerce
  .number({ error: "RATE_LIMIT_PER_MIN geçerli bir sayı olmalıdır." })
  .int("RATE_LIMIT_PER_MIN tam sayı olmalıdır.")
  .positive("RATE_LIMIT_PER_MIN pozitif bir tam sayı olmalıdır.")
  .max(1000, "RATE_LIMIT_PER_MIN en fazla 1000 olabilir.")
  .default(10);

export interface RateLimitOptions {
  limit?: number;
  windowMs?: number;
  now?: number;
}

export interface RateLimitResult {
  allowed: boolean;
  limit: number;
  remaining: number;
  resetAt: number;
  retryAfterSeconds: number;
}

interface RateLimitStoreState {
  hits: Map<string, number[]>;
  lastCleanupAt: number;
}

const globalStore = globalThis as typeof globalThis & {
  __moodflixRateLimitState?: RateLimitStoreState;
};

function getStoreState(): RateLimitStoreState {
  return (globalStore.__moodflixRateLimitState ??= {
    hits: new Map<string, number[]>(),
    lastCleanupAt: Date.now(),
  });
}

export function resetRateLimitStore(): void {
  const state = getStoreState();
  state.hits.clear();
  state.lastCleanupAt = Date.now();
}

export function getRateLimitPerMin(rawValue = process.env.RATE_LIMIT_PER_MIN): number {
  const trimmed = rawValue?.trim();
  return rateLimitPerMinSchema.parse(trimmed && trimmed.length > 0 ? trimmed : undefined);
}

export function getClientIp(request: Request): string {
  const forwarded = request.headers.get("x-forwarded-for")?.split(",")[0]?.trim();
  const realIp = request.headers.get("x-real-ip")?.trim();
  const raw = (forwarded || realIp || "").toLowerCase();
  if (!raw || raw.length > MAX_IP_LENGTH) return "unknown";

  const unmapped = raw.startsWith("::ffff:") ? raw.slice(7) : raw;
  const normalized = unmapped.replace(IPV4_WITH_PORT_PATTERN, "$1");
  return SAFE_IP_PATTERN.test(normalized) ? normalized : "unknown";
}

function pruneExpiredEntries(state: RateLimitStoreState, now: number, windowMs: number): void {
  if (now - state.lastCleanupAt < DEFAULT_WINDOW_MS && state.hits.size < MAX_TRACKED_IPS) return;
  for (const [ip, timestamps] of state.hits.entries()) {
    const active = timestamps.filter((ts) => now - ts < windowMs);
    if (active.length === 0) state.hits.delete(ip);
    else state.hits.set(ip, active);
  }
  state.lastCleanupAt = now;
}

export function checkRateLimit(identifier: string, options?: RateLimitOptions): RateLimitResult {
  const limit = options?.limit ?? getRateLimitPerMin();
  const windowMs = options?.windowMs ?? DEFAULT_WINDOW_MS;
  const now = options?.now ?? Date.now();
  const key = identifier.trim() || "unknown";
  const state = getStoreState();

  pruneExpiredEntries(state, now, windowMs);
  if (!state.hits.has(key) && state.hits.size >= MAX_TRACKED_IPS) {
    const oldestKey = state.hits.keys().next().value;
    if (oldestKey !== undefined) state.hits.delete(oldestKey);
  }

  const active = (state.hits.get(key) ?? []).filter((ts) => now - ts < windowMs);
  if (active.length >= limit) {
    state.hits.set(key, active);
    const resetAt = (active[0] ?? now) + windowMs;
    const retryAfterSeconds = Math.max(1, Math.ceil((resetAt - now) / 1000));
    return { allowed: false, limit, remaining: 0, resetAt, retryAfterSeconds };
  }

  active.push(now);
  state.hits.set(key, active);
  const resetAt = (active[0] ?? now) + windowMs;
  const remaining = Math.max(0, limit - active.length);
  return { allowed: true, limit, remaining, resetAt, retryAfterSeconds: 0 };
}

export function buildRateLimitHeaders(result: RateLimitResult): Record<string, string> {
  const headers: Record<string, string> = {
    "X-RateLimit-Limit": String(result.limit),
    "X-RateLimit-Remaining": String(result.remaining),
    "X-RateLimit-Reset": String(Math.ceil(result.resetAt / 1000)),
  };
  if (!result.allowed) headers["Retry-After"] = String(result.retryAfterSeconds);
  return headers;
}

export function assertRateLimit(request: Request, options?: RateLimitOptions): RateLimitResult {
  const result = checkRateLimit(getClientIp(request), options);
  if (!result.allowed) {
    throw new ApiError(429, ERROR_MESSAGES.RATE_LIMITED, buildRateLimitHeaders(result));
  }
  return result;
}

export function enforceRateLimit(request: Request, options?: RateLimitOptions): Response | null {
  const result = checkRateLimit(getClientIp(request), options);
  return result.allowed
    ? null
    : createErrorResponse(429, ERROR_MESSAGES.RATE_LIMITED, buildRateLimitHeaders(result));
}
