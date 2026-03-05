import { Request, Response, NextFunction } from 'express';
import { rateLimitService } from '../services/RateLimitService';
import { ErrorCode } from '../types';

/**
 * Get identifier for rate limiting based on user type
 * - For authenticated users: use userId
 * - For anonymous users: use IP address
 * @param req - Express request object
 * @returns Identifier string for rate limiting
 */
const getIdentifier = (req: Request): string => {
    // If user is authenticated, use userId
    if (req.user?.userId) {
        return `user:${req.user.userId}`;
    }

    // For anonymous users, use IP address
    // Check for IP in various headers (for proxy/load balancer scenarios)
    const ip =
        req.headers['x-forwarded-for']?.toString().split(',')[0].trim() ||
        req.headers['x-real-ip']?.toString() ||
        req.socket.remoteAddress ||
        'unknown';

    return `ip:${ip}`;
};

/**
 * Rate limit middleware
 * Checks if the user/IP has exceeded the rate limit
 * - For authenticated users: uses userId as identifier
 * - For anonymous users: uses IP address as identifier
 * Returns 429 Too Many Requests if limit is exceeded
 */
export const rateLimitMiddleware = async (
    req: Request,
    res: Response,
    next: NextFunction
): Promise<void> => {
    try {
        // Get identifier based on user type
        const identifier = getIdentifier(req);

        // Check if rate limit is exceeded
        const isLimited = await rateLimitService.checkLimit(identifier);

        if (isLimited) {
            res.status(429).json({
                error: {
                    code: ErrorCode.RATE_LIMIT_EXCEEDED,
                    message: 'Too many requests. Please try again later.',
                },
            });
            return;
        }

        // Record this request
        await rateLimitService.recordRequest(identifier);

        // Get remaining quota for response headers
        const remaining = await rateLimitService.getRemainingQuota(identifier);

        // Add rate limit headers to response
        res.setHeader('X-RateLimit-Limit', process.env.RATE_LIMIT_MAX_REQUESTS || '5');
        res.setHeader('X-RateLimit-Remaining', remaining.toString());

        next();
    } catch (error: any) {
        // If Redis fails, log error but allow request to proceed
        // This prevents rate limiting from blocking the entire service
        console.error('Rate limit middleware error:', error);
        next();
    }
};
