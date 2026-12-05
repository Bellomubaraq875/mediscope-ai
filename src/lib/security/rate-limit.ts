/**
 * Rate limiting.
 *
 * Default: an in-memory fixed window. This is per server instance, so on Vercel (many short-lived
 * serverless instances) it only slows down a single abuser hitting one warm instance. It is NOT a
 * reliable defence on its own.
 *
 * Optional: set UPSTASH_REDIS_REST_URL and UPSTASH_REDIS_REST_TOKEN to use a shared limiter over
 * Upstash's REST API (plain fetch, no extra dependency). If that call fails we fall back to the
 * in-memory limiter rather than blocking every user.
 */
export interface RateLimitResult {
  limited: boolean;
  retryAfterSeconds: number;
}

export interface RateLimiter {
  check(key: string): Promise<RateLimitResult>;
}

export interface RateLimitConfig {
  limit: number;
  windowSeconds: number;
}

export const DEFAULT_RATE_LIMIT: RateLimitConfig = { limit: 6, windowSeconds: 60 };

export function createInMemoryRateLimiter(config: RateLimitConfig = DEFAULT_RATE_LIMIT, now: () => number = Date.now): RateLimiter {
  const buckets = new Map<string, { count: number; resetAt: number }>();
  return {
    async check(key) {
      const t = now();
      // Opportunistic cleanup keeps the map bounded on long-lived instances.
      if (buckets.size > 5000) for (const [k, v] of buckets) if (v.resetAt <= t) buckets.delete(k);
      const current = buckets.get(key);
      if (!current || current.resetAt <= t) {
        buckets.set(key, { count: 1, resetAt: t + config.windowSeconds * 1000 });
        return { limited: false, retryAfterSeconds: 0 };
      }
      current.count += 1;
      return { limited: current.count > config.limit, retryAfterSeconds: Math.max(1, Math.ceil((current.resetAt - t) / 1000)) };
    },
  };
}

export function createUpstashRateLimiter(
  restUrl: string,
  token: string,
  config: RateLimitConfig = DEFAULT_RATE_LIMIT,
  fallback: RateLimiter = createInMemoryRateLimiter(config),
  fetchImpl: typeof fetch = fetch,
): RateLimiter {
  return {
    async check(key) {
      try {
        const redisKey = `mediscope:rl:${key}`;
        const response = await fetchImpl(`${restUrl.replace(/\/$/, '')}/pipeline`, {
          method: 'POST',
          headers: { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' },
          body: JSON.stringify([['INCR', redisKey], ['EXPIRE', redisKey, String(config.windowSeconds), 'NX'], ['TTL', redisKey]]),
          signal: AbortSignal.timeout(1500),
        });
        if (!response.ok) throw new Error(`rate-limit store responded ${response.status}`);
        const rows = (await response.json()) as { result?: unknown }[];
        const count = Number(rows[0]?.result);
        const ttl = Number(rows[2]?.result);
        if (!Number.isFinite(count)) throw new Error('unexpected rate-limit store response');
        return { limited: count > config.limit, retryAfterSeconds: ttl > 0 ? ttl : config.windowSeconds };
      } catch {
        return fallback.check(key);
      }
    },
  };
}

let singleton: RateLimiter | undefined;

export function getRateLimiter(): RateLimiter {
  if (!singleton) {
    const url = process.env.UPSTASH_REDIS_REST_URL;
    const token = process.env.UPSTASH_REDIS_REST_TOKEN;
    singleton = url && token ? createUpstashRateLimiter(url, token) : createInMemoryRateLimiter();
  }
  return singleton;
}
