import Redis from 'ioredis';

// Rate limit configuration
const RATE_LIMIT_WINDOW_MS = parseInt(process.env.RATE_LIMIT_WINDOW_MS || '60000', 10); // 1 minute
const RATE_LIMIT_MAX_REQUESTS = parseInt(process.env.RATE_LIMIT_MAX_REQUESTS || '5', 10); // 5 requests

// Error codes
export enum RateLimitErrorCode {
    RATE_LIMIT_EXCEEDED = 'RATE_LIMIT_EXCEEDED',
    REDIS_CONNECTION_ERROR = 'REDIS_CONNECTION_ERROR',
}

export class RateLimitError extends Error {
    constructor(public code: RateLimitErrorCode, message: string) {
        super(message);
        this.name = 'RateLimitError';
    }
}

export class RateLimitService {
    private redis: Redis;

    constructor() {
        // Initialize Redis client
        const redisUrl = process.env.REDIS_URL || 'redis://localhost:6379';
        this.redis = new Redis(redisUrl, {
            maxRetriesPerRequest: 3,
            retryStrategy: (times: number) => {
                const delay = Math.min(times * 50, 2000);
                return delay;
            },
        });

        // Handle Redis connection errors
        this.redis.on('error', (error) => {
            console.error('Redis connection error:', error);
        });
    }

    /**
     * Get the Redis key for rate limiting
     * @param identifier - User identifier (IP address or user ID)
     * @returns Redis key
     */
    private getRateLimitKey(identifier: string): string {
        return `rate_limit:${identifier}`;
    }

    /**
     * Check if the identifier has exceeded the rate limit
     * @param identifier - User identifier (IP address or user ID)
     * @returns True if limit exceeded, false otherwise
     * @throws RateLimitError if Redis connection fails
     */
    async checkLimit(identifier: string): Promise<boolean> {
        try {
            const key = this.getRateLimitKey(identifier);
            const count = await this.redis.get(key);

            if (!count) {
                // No previous requests, not rate limited
                return false;
            }

            const requestCount = parseInt(count, 10);
            return requestCount >= RATE_LIMIT_MAX_REQUESTS;
        } catch (error) {
            console.error('Error checking rate limit:', error);
            throw new RateLimitError(
                RateLimitErrorCode.REDIS_CONNECTION_ERROR,
                'Failed to check rate limit'
            );
        }
    }

    /**
     * Record a request and set expiry time
     * @param identifier - User identifier (IP address or user ID)
     * @throws RateLimitError if Redis connection fails
     */
    async recordRequest(identifier: string): Promise<void> {
        try {
            const key = this.getRateLimitKey(identifier);
            const windowSeconds = Math.ceil(RATE_LIMIT_WINDOW_MS / 1000);

            // Increment the counter
            const count = await this.redis.incr(key);

            // Set expiry only on first request (when count is 1)
            if (count === 1) {
                await this.redis.expire(key, windowSeconds);
            }
        } catch (error) {
            console.error('Error recording request:', error);
            throw new RateLimitError(
                RateLimitErrorCode.REDIS_CONNECTION_ERROR,
                'Failed to record request'
            );
        }
    }

    /**
     * Get the remaining quota for an identifier
     * @param identifier - User identifier (IP address or user ID)
     * @returns Number of remaining requests allowed
     * @throws RateLimitError if Redis connection fails
     */
    async getRemainingQuota(identifier: string): Promise<number> {
        try {
            const key = this.getRateLimitKey(identifier);
            const count = await this.redis.get(key);

            if (!count) {
                return RATE_LIMIT_MAX_REQUESTS;
            }

            const requestCount = parseInt(count, 10);
            const remaining = RATE_LIMIT_MAX_REQUESTS - requestCount;
            return Math.max(0, remaining);
        } catch (error) {
            console.error('Error getting remaining quota:', error);
            throw new RateLimitError(
                RateLimitErrorCode.REDIS_CONNECTION_ERROR,
                'Failed to get remaining quota'
            );
        }
    }

    /**
     * Reset the rate limit for an identifier (used for testing)
     * @param identifier - User identifier (IP address or user ID)
     * @throws RateLimitError if Redis connection fails
     */
    async resetLimit(identifier: string): Promise<void> {
        try {
            const key = this.getRateLimitKey(identifier);
            await this.redis.del(key);
        } catch (error) {
            console.error('Error resetting limit:', error);
            throw new RateLimitError(
                RateLimitErrorCode.REDIS_CONNECTION_ERROR,
                'Failed to reset limit'
            );
        }
    }

    /**
     * Close the Redis connection (for cleanup)
     */
    async disconnect(): Promise<void> {
        await this.redis.quit();
    }
}

// Export singleton instance
export const rateLimitService = new RateLimitService();
