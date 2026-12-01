/**
 * Sliding-window Rate Limiter for Abuse & Scraper Protection (THREAT_MODEL.md T7)
 */

export interface RateLimitCheckResult {
  allowed: boolean;
  remaining: number;
  retryAfterSeconds: number;
}

export class SlidingWindowRateLimiter {
  private buckets = new Map<string, number[]>();

  constructor(
    private readonly maxRequests: number = 20,
    private readonly windowMs: number = 60_000
  ) {}

  public check(key: string, nowMs: number = Date.now()): RateLimitCheckResult {
    const cutoff = nowMs - this.windowMs;
    const timestamps = (this.buckets.get(key) || []).filter((t) => t > cutoff);

    if (timestamps.length >= this.maxRequests) {
      const oldest = timestamps[0];
      const retryAfterMs = Math.max(1000, oldest + this.windowMs - nowMs);
      this.buckets.set(key, timestamps);
      return {
        allowed: false,
        remaining: 0,
        retryAfterSeconds: Math.ceil(retryAfterMs / 1000),
      };
    }

    timestamps.push(nowMs);
    this.buckets.set(key, timestamps);
    return {
      allowed: true,
      remaining: Math.max(0, this.maxRequests - timestamps.length),
      retryAfterSeconds: 0,
    };
  }

  public reset(key?: string): void {
    if (key) {
      this.buckets.delete(key);
    } else {
      this.buckets.clear();
    }
  }
}

export const identifyRateLimiter = new SlidingWindowRateLimiter(30, 60_000);
export const askRateLimiter = new SlidingWindowRateLimiter(40, 60_000);
