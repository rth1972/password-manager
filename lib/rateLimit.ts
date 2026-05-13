/**
 * Simple in-memory rate limiter.
 * For a production deployment, replace the store with Redis (e.g. @upstash/ratelimit).
 */

interface Bucket {
  count:     number;
  resetAt:   number;
}

const store = new Map<string, Bucket>();

// Clean up old entries every 5 minutes to prevent memory leaks
setInterval(() => {
  const now = Date.now();
  for (const [key, bucket] of store) {
    if (bucket.resetAt < now) store.delete(key);
  }
}, 5 * 60 * 1000);

/**
 * @param key      Identifier (e.g. IP address or "email:foo@bar.com")
 * @param limit    Max requests allowed in the window
 * @param windowMs Window duration in milliseconds
 * @returns  { allowed: boolean; remaining: number; resetAt: number }
 */
export function rateLimit(
  key: string,
  limit: number,
  windowMs: number
): { allowed: boolean; remaining: number; resetAt: number } {
  const now = Date.now();
  let bucket = store.get(key);

  if (!bucket || bucket.resetAt < now) {
    bucket = { count: 0, resetAt: now + windowMs };
    store.set(key, bucket);
  }

  bucket.count++;
  const remaining = Math.max(0, limit - bucket.count);
  return {
    allowed:  bucket.count <= limit,
    remaining,
    resetAt:  bucket.resetAt,
  };
}
