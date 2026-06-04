// Simple in-memory rate limiter for API routes
// For production with multiple instances, use Redis instead.

interface RateLimitEntry {
  count: number;
  resetAt: number;
}

const store = new Map<string, RateLimitEntry>();

// Cleanup old entries every 5 minutes
setInterval(() => {
  const now = Date.now();
  for (const [key, entry] of store) {
    if (entry.resetAt < now) store.delete(key);
  }
}, 5 * 60 * 1000);

export interface RateLimitConfig {
  /** Max requests per window */
  limit: number;
  /** Window in seconds */
  windowSec: number;
}

export interface RateLimitResult {
  allowed: boolean;
  remaining: number;
  resetAt: number;
}

/**
 * Check rate limit for a given key (e.g., IP + endpoint).
 * Returns whether the request is allowed.
 */
export function checkRateLimit(key: string, config: RateLimitConfig): RateLimitResult {
  const now = Date.now();
  const entry = store.get(key);

  if (!entry || entry.resetAt < now) {
    // New window
    store.set(key, { count: 1, resetAt: now + config.windowSec * 1000 });
    return { allowed: true, remaining: config.limit - 1, resetAt: now + config.windowSec * 1000 };
  }

  if (entry.count >= config.limit) {
    return { allowed: false, remaining: 0, resetAt: entry.resetAt };
  }

  entry.count++;
  return { allowed: true, remaining: config.limit - entry.count, resetAt: entry.resetAt };
}

/** Preset rate limit configs */
export const RATE_LIMITS = {
  /** Checkout: 5 per minute per IP */
  checkout: { limit: 5, windowSec: 60 },
  /** Track order: 20 per minute per IP */
  track: { limit: 20, windowSec: 60 },
  /** Auth login: 10 per minute per IP */
  auth: { limit: 10, windowSec: 60 },
  /** Webhook: 100 per minute (from Midtrans) */
  webhook: { limit: 100, windowSec: 60 },
  /** General API: 60 per minute per IP */
  general: { limit: 60, windowSec: 60 },
} as const;
