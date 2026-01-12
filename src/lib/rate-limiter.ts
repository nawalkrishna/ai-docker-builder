

export interface RateLimitResult {
    success: boolean;
    limit: number;
    remaining: number;
    reset: number;
}

interface LimiterOptions {
    windowMs: number;
    maxRequests: number;
}

class InMemoryRateLimiter {
    private cache = new Map<string, { count: number; lastReset: number }>();

    async check(key: string, options: LimiterOptions): Promise<RateLimitResult> {
        const now = Date.now();
        const entry = this.cache.get(key) || { count: 0, lastReset: now };

        if (now - entry.lastReset > options.windowMs) {
            entry.count = 1;
            entry.lastReset = now;
        } else {
            entry.count++;
        }

        this.cache.set(key, entry);

        const remaining = Math.max(0, options.maxRequests - entry.count);
        const reset = entry.lastReset + options.windowMs;

        return {
            success: entry.count <= options.maxRequests,
            limit: options.maxRequests,
            remaining,
            reset,
        };
    }
}


export const rateLimiter = new InMemoryRateLimiter();
