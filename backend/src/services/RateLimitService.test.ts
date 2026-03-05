import { RateLimitService } from './RateLimitService';

describe('RateLimitService', () => {
    let rateLimitService: RateLimitService;

    beforeEach(() => {
        rateLimitService = new RateLimitService();
    });

    afterEach(async () => {
        // Clean up Redis connection
        await rateLimitService.disconnect();
    });

    describe('checkLimit', () => {
        it('should return false for first request', async () => {
            const identifier = 'test-user-1';
            await rateLimitService.resetLimit(identifier);

            const isLimited = await rateLimitService.checkLimit(identifier);
            expect(isLimited).toBe(false);
        });

        it('should return false when under limit', async () => {
            const identifier = 'test-user-2';
            await rateLimitService.resetLimit(identifier);

            // Make 3 requests (under the limit of 5)
            await rateLimitService.recordRequest(identifier);
            await rateLimitService.recordRequest(identifier);
            await rateLimitService.recordRequest(identifier);

            const isLimited = await rateLimitService.checkLimit(identifier);
            expect(isLimited).toBe(false);
        });

        it('should return true when limit is reached', async () => {
            const identifier = 'test-user-3';
            await rateLimitService.resetLimit(identifier);

            // Make 5 requests (at the limit)
            for (let i = 0; i < 5; i++) {
                await rateLimitService.recordRequest(identifier);
            }

            const isLimited = await rateLimitService.checkLimit(identifier);
            expect(isLimited).toBe(true);
        });

        it('should return true when limit is exceeded', async () => {
            const identifier = 'test-user-4';
            await rateLimitService.resetLimit(identifier);

            // Make 6 requests (over the limit)
            for (let i = 0; i < 6; i++) {
                await rateLimitService.recordRequest(identifier);
            }

            const isLimited = await rateLimitService.checkLimit(identifier);
            expect(isLimited).toBe(true);
        });
    });

    describe('recordRequest', () => {
        it('should increment request count', async () => {
            const identifier = 'test-user-5';
            await rateLimitService.resetLimit(identifier);

            // Record first request
            await rateLimitService.recordRequest(identifier);
            let remaining = await rateLimitService.getRemainingQuota(identifier);
            expect(remaining).toBe(4);

            // Record second request
            await rateLimitService.recordRequest(identifier);
            remaining = await rateLimitService.getRemainingQuota(identifier);
            expect(remaining).toBe(3);
        });

        it('should set expiry on first request', async () => {
            const identifier = 'test-user-6';
            await rateLimitService.resetLimit(identifier);

            await rateLimitService.recordRequest(identifier);

            // Wait a bit and check that the key still exists
            await new Promise((resolve) => setTimeout(resolve, 100));
            const remaining = await rateLimitService.getRemainingQuota(identifier);
            expect(remaining).toBe(4);
        });
    });

    describe('getRemainingQuota', () => {
        it('should return max requests for new identifier', async () => {
            const identifier = 'test-user-7';
            await rateLimitService.resetLimit(identifier);

            const remaining = await rateLimitService.getRemainingQuota(identifier);
            expect(remaining).toBe(5);
        });

        it('should return correct remaining quota', async () => {
            const identifier = 'test-user-8';
            await rateLimitService.resetLimit(identifier);

            // Make 2 requests
            await rateLimitService.recordRequest(identifier);
            await rateLimitService.recordRequest(identifier);

            const remaining = await rateLimitService.getRemainingQuota(identifier);
            expect(remaining).toBe(3);
        });

        it('should return 0 when limit is exceeded', async () => {
            const identifier = 'test-user-9';
            await rateLimitService.resetLimit(identifier);

            // Make 6 requests (over the limit)
            for (let i = 0; i < 6; i++) {
                await rateLimitService.recordRequest(identifier);
            }

            const remaining = await rateLimitService.getRemainingQuota(identifier);
            expect(remaining).toBe(0);
        });
    });

    describe('resetLimit', () => {
        it('should reset the rate limit counter', async () => {
            const identifier = 'test-user-10';

            // Make some requests
            await rateLimitService.recordRequest(identifier);
            await rateLimitService.recordRequest(identifier);
            await rateLimitService.recordRequest(identifier);

            // Reset the limit
            await rateLimitService.resetLimit(identifier);

            // Check that quota is back to max
            const remaining = await rateLimitService.getRemainingQuota(identifier);
            expect(remaining).toBe(5);
        });
    });

    describe('rate limit enforcement', () => {
        it('should enforce rate limit across multiple requests', async () => {
            const identifier = 'test-user-11';
            await rateLimitService.resetLimit(identifier);

            // Make requests up to the limit
            for (let i = 0; i < 5; i++) {
                const isLimited = await rateLimitService.checkLimit(identifier);
                expect(isLimited).toBe(false);
                await rateLimitService.recordRequest(identifier);
            }

            // Next request should be rate limited
            const isLimited = await rateLimitService.checkLimit(identifier);
            expect(isLimited).toBe(true);
        });

        it('should isolate rate limits between different identifiers', async () => {
            const identifier1 = 'test-user-12';
            const identifier2 = 'test-user-13';
            await rateLimitService.resetLimit(identifier1);
            await rateLimitService.resetLimit(identifier2);

            // Max out identifier1
            for (let i = 0; i < 5; i++) {
                await rateLimitService.recordRequest(identifier1);
            }

            // identifier1 should be limited
            const isLimited1 = await rateLimitService.checkLimit(identifier1);
            expect(isLimited1).toBe(true);

            // identifier2 should not be limited
            const isLimited2 = await rateLimitService.checkLimit(identifier2);
            expect(isLimited2).toBe(false);
        });
    });
});
