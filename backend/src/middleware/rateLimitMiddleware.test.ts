import { Request, Response, NextFunction } from 'express';
import { rateLimitMiddleware } from './rateLimitMiddleware';
import { rateLimitService } from '../services/RateLimitService';
import { ErrorCode } from '../types';

// Mock the RateLimitService
jest.mock('../services/RateLimitService', () => ({
    rateLimitService: {
        checkLimit: jest.fn(),
        recordRequest: jest.fn(),
        getRemainingQuota: jest.fn(),
    },
}));

describe('rateLimitMiddleware', () => {
    let mockRequest: Partial<Request>;
    let mockResponse: Partial<Response>;
    let mockNext: NextFunction;
    let jsonMock: jest.Mock;
    let setHeaderMock: jest.Mock;

    beforeEach(() => {
        // Reset mocks
        jest.clearAllMocks();

        // Setup mock request
        mockRequest = {
            headers: {},
            socket: {
                remoteAddress: '192.168.1.1',
            } as any,
        };

        // Setup mock response
        jsonMock = jest.fn();
        setHeaderMock = jest.fn();
        mockResponse = {
            status: jest.fn().mockReturnThis(),
            json: jsonMock,
            setHeader: setHeaderMock,
        };

        // Setup mock next
        mockNext = jest.fn();
    });

    describe('Anonymous user rate limiting', () => {
        it('should use IP address as identifier for anonymous users', async () => {
            // Setup
            (rateLimitService.checkLimit as jest.Mock).mockResolvedValue(false);
            (rateLimitService.getRemainingQuota as jest.Mock).mockResolvedValue(4);

            // Execute
            await rateLimitMiddleware(
                mockRequest as Request,
                mockResponse as Response,
                mockNext
            );

            // Verify
            expect(rateLimitService.checkLimit).toHaveBeenCalledWith('ip:192.168.1.1');
            expect(rateLimitService.recordRequest).toHaveBeenCalledWith('ip:192.168.1.1');
            expect(mockNext).toHaveBeenCalled();
        });

        it('should use x-forwarded-for header if available', async () => {
            // Setup
            mockRequest.headers = {
                'x-forwarded-for': '203.0.113.1, 198.51.100.1',
            };
            (rateLimitService.checkLimit as jest.Mock).mockResolvedValue(false);
            (rateLimitService.getRemainingQuota as jest.Mock).mockResolvedValue(4);

            // Execute
            await rateLimitMiddleware(
                mockRequest as Request,
                mockResponse as Response,
                mockNext
            );

            // Verify - should use first IP in the list
            expect(rateLimitService.checkLimit).toHaveBeenCalledWith('ip:203.0.113.1');
        });

        it('should use x-real-ip header if x-forwarded-for is not available', async () => {
            // Setup
            mockRequest.headers = {
                'x-real-ip': '203.0.113.5',
            };
            (rateLimitService.checkLimit as jest.Mock).mockResolvedValue(false);
            (rateLimitService.getRemainingQuota as jest.Mock).mockResolvedValue(4);

            // Execute
            await rateLimitMiddleware(
                mockRequest as Request,
                mockResponse as Response,
                mockNext
            );

            // Verify
            expect(rateLimitService.checkLimit).toHaveBeenCalledWith('ip:203.0.113.5');
        });
    });

    describe('Authenticated user rate limiting', () => {
        it('should use userId as identifier for authenticated users', async () => {
            // Setup
            mockRequest.user = {
                userId: 'user-123',
                username: 'testuser',
            };
            (rateLimitService.checkLimit as jest.Mock).mockResolvedValue(false);
            (rateLimitService.getRemainingQuota as jest.Mock).mockResolvedValue(4);

            // Execute
            await rateLimitMiddleware(
                mockRequest as Request,
                mockResponse as Response,
                mockNext
            );

            // Verify
            expect(rateLimitService.checkLimit).toHaveBeenCalledWith('user:user-123');
            expect(rateLimitService.recordRequest).toHaveBeenCalledWith('user:user-123');
            expect(mockNext).toHaveBeenCalled();
        });

        it('should prioritize userId over IP address', async () => {
            // Setup
            mockRequest.user = {
                userId: 'user-456',
                username: 'testuser',
            };
            mockRequest.headers = {
                'x-forwarded-for': '203.0.113.1',
            };
            (rateLimitService.checkLimit as jest.Mock).mockResolvedValue(false);
            (rateLimitService.getRemainingQuota as jest.Mock).mockResolvedValue(4);

            // Execute
            await rateLimitMiddleware(
                mockRequest as Request,
                mockResponse as Response,
                mockNext
            );

            // Verify - should use userId, not IP
            expect(rateLimitService.checkLimit).toHaveBeenCalledWith('user:user-456');
            expect(rateLimitService.checkLimit).not.toHaveBeenCalledWith(
                expect.stringContaining('ip:')
            );
        });
    });

    describe('Rate limit enforcement', () => {
        it('should allow request when limit is not exceeded', async () => {
            // Setup
            (rateLimitService.checkLimit as jest.Mock).mockResolvedValue(false);
            (rateLimitService.getRemainingQuota as jest.Mock).mockResolvedValue(3);

            // Execute
            await rateLimitMiddleware(
                mockRequest as Request,
                mockResponse as Response,
                mockNext
            );

            // Verify
            expect(rateLimitService.recordRequest).toHaveBeenCalled();
            expect(mockNext).toHaveBeenCalled();
            expect(mockResponse.status).not.toHaveBeenCalledWith(429);
        });

        it('should block request when limit is exceeded', async () => {
            // Setup
            (rateLimitService.checkLimit as jest.Mock).mockResolvedValue(true);

            // Execute
            await rateLimitMiddleware(
                mockRequest as Request,
                mockResponse as Response,
                mockNext
            );

            // Verify
            expect(mockResponse.status).toHaveBeenCalledWith(429);
            expect(jsonMock).toHaveBeenCalledWith({
                error: {
                    code: ErrorCode.RATE_LIMIT_EXCEEDED,
                    message: 'Too many requests. Please try again later.',
                },
            });
            expect(rateLimitService.recordRequest).not.toHaveBeenCalled();
            expect(mockNext).not.toHaveBeenCalled();
        });

        it('should set rate limit headers on successful request', async () => {
            // Setup
            process.env.RATE_LIMIT_MAX_REQUESTS = '5';
            (rateLimitService.checkLimit as jest.Mock).mockResolvedValue(false);
            (rateLimitService.getRemainingQuota as jest.Mock).mockResolvedValue(2);

            // Execute
            await rateLimitMiddleware(
                mockRequest as Request,
                mockResponse as Response,
                mockNext
            );

            // Verify
            expect(setHeaderMock).toHaveBeenCalledWith('X-RateLimit-Limit', '5');
            expect(setHeaderMock).toHaveBeenCalledWith('X-RateLimit-Remaining', '2');
        });
    });

    describe('Error handling', () => {
        it('should allow request to proceed if Redis fails', async () => {
            // Setup
            const consoleErrorSpy = jest.spyOn(console, 'error').mockImplementation();
            (rateLimitService.checkLimit as jest.Mock).mockRejectedValue(
                new Error('Redis connection failed')
            );

            // Execute
            await rateLimitMiddleware(
                mockRequest as Request,
                mockResponse as Response,
                mockNext
            );

            // Verify - should allow request despite error
            expect(mockNext).toHaveBeenCalled();
            expect(consoleErrorSpy).toHaveBeenCalled();
            expect(mockResponse.status).not.toHaveBeenCalledWith(429);

            consoleErrorSpy.mockRestore();
        });

        it('should log error when recordRequest fails', async () => {
            // Setup
            const consoleErrorSpy = jest.spyOn(console, 'error').mockImplementation();
            (rateLimitService.checkLimit as jest.Mock).mockResolvedValue(false);
            (rateLimitService.recordRequest as jest.Mock).mockRejectedValue(
                new Error('Redis write failed')
            );

            // Execute
            await rateLimitMiddleware(
                mockRequest as Request,
                mockResponse as Response,
                mockNext
            );

            // Verify - should allow request despite error
            expect(mockNext).toHaveBeenCalled();
            expect(consoleErrorSpy).toHaveBeenCalled();

            consoleErrorSpy.mockRestore();
        });
    });
});
