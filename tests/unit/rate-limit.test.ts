import { describe, expect, it, vi } from 'vitest';
import { createInMemoryRateLimiter, createUpstashRateLimiter } from '@/lib/security/rate-limit';

describe('in-memory rate limiter', () => {
  it('allows up to the limit, then blocks, then resets after the window', async () => {
    let now = 1_000_000;
    const limiter = createInMemoryRateLimiter({ limit: 2, windowSeconds: 60 }, () => now);
    expect((await limiter.check('a')).limited).toBe(false);
    expect((await limiter.check('a')).limited).toBe(false);
    const blocked = await limiter.check('a');
    expect(blocked.limited).toBe(true);
    expect(blocked.retryAfterSeconds).toBeGreaterThan(0);
    expect((await limiter.check('b')).limited).toBe(false);
    now += 61_000;
    expect((await limiter.check('a')).limited).toBe(false);
  });
});

describe('Upstash limiter (fake fetch: store protocol is NOT verified against a live Upstash instance)', () => {
  const cfg = { limit: 2, windowSeconds: 60 };
  it('limits using the shared count', async () => {
    const fetchImpl = vi.fn().mockResolvedValue(new Response(JSON.stringify([{ result: 3 }, { result: 1 }, { result: 42 }])));
    const result = await createUpstashRateLimiter('https://example.upstash.io', 'token', cfg, undefined, fetchImpl as unknown as typeof fetch).check('ip');
    expect(result).toEqual({ limited: true, retryAfterSeconds: 42 });
  });
  it('falls back to the in-memory limiter if the store is unreachable', async () => {
    const fetchImpl = vi.fn().mockRejectedValue(new Error('network'));
    const limiter = createUpstashRateLimiter('https://example.upstash.io', 'token', cfg, createInMemoryRateLimiter(cfg), fetchImpl as unknown as typeof fetch);
    expect((await limiter.check('ip')).limited).toBe(false);
  });
});
