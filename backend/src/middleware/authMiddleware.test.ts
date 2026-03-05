import { Request, Response, NextFunction } from 'express';
import { verifyToken, optionalAuth } from './authMiddleware';
import { authService } from '../services/AuthService';
import { ErrorCode } from '../types';

// Mock the authService
jest.mock('../services/AuthService', () => ({
    authService: {
        verifyToken: jest.fn(),
    },
}));

describe('Authentication Middleware', () => {
    let mockRequest: Partial<Request>;
    let mockResponse: Partial<Response>;
    let mockNext: NextFunction;
    let jsonMock: jest.Mock;
    let statusMock: jest.Mock;

    beforeEach(() => {
        // Reset mocks
        jest.clearAllMocks();

        // Setup mock response
        jsonMock = jest.fn();
        statusMock = jest.fn().mockReturnValue({ json: jsonMock });

        mockRequest = {
            headers: {},
        };

        mockResponse = {
            status: statusMock,
            json: jsonMock,
        };

        mockNext = jest.fn();
    });

    describe('verifyToken', () => {
        it('should attach user info to request when token is valid', async () => {
            // Arrange
            const validToken = 'valid.jwt.token';
            const userId = 'user-123';
            mockRequest.headers = {
                authorization: `Bearer ${validToken}`,
            };

            (authService.verifyToken as jest.Mock).mockResolvedValue({
                userId,
            });

            // Act
            await verifyToken(
                mockRequest as Request,
                mockResponse as Response,
                mockNext
            );

            // Assert
            expect(authService.verifyToken).toHaveBeenCalledWith(validToken);
            expect(mockRequest.user).toEqual({
                userId,
                username: '',
            });
            expect(mockNext).toHaveBeenCalled();
            expect(statusMock).not.toHaveBeenCalled();
        });

        it('should return 401 when Authorization header is missing', async () => {
            // Arrange
            mockRequest.headers = {};

            // Act
            await verifyToken(
                mockRequest as Request,
                mockResponse as Response,
                mockNext
            );

            // Assert
            expect(statusMock).toHaveBeenCalledWith(401);
            expect(jsonMock).toHaveBeenCalledWith({
                error: {
                    code: ErrorCode.MISSING_TOKEN,
                    message: 'Authorization token is required',
                },
            });
            expect(mockNext).not.toHaveBeenCalled();
        });

        it('should return 401 when Authorization header does not start with Bearer', async () => {
            // Arrange
            mockRequest.headers = {
                authorization: 'InvalidFormat token',
            };

            // Act
            await verifyToken(
                mockRequest as Request,
                mockResponse as Response,
                mockNext
            );

            // Assert
            expect(statusMock).toHaveBeenCalledWith(401);
            expect(jsonMock).toHaveBeenCalledWith({
                error: {
                    code: ErrorCode.MISSING_TOKEN,
                    message: 'Authorization token is required',
                },
            });
            expect(mockNext).not.toHaveBeenCalled();
        });

        it('should return 401 when token is expired', async () => {
            // Arrange
            const expiredToken = 'expired.jwt.token';
            mockRequest.headers = {
                authorization: `Bearer ${expiredToken}`,
            };

            const error = new Error('Token expired');
            (error as any).code = 'TOKEN_EXPIRED';
            (authService.verifyToken as jest.Mock).mockRejectedValue(error);

            // Act
            await verifyToken(
                mockRequest as Request,
                mockResponse as Response,
                mockNext
            );

            // Assert
            expect(statusMock).toHaveBeenCalledWith(401);
            expect(jsonMock).toHaveBeenCalledWith({
                error: {
                    code: ErrorCode.TOKEN_EXPIRED,
                    message: 'Token has expired',
                },
            });
            expect(mockNext).not.toHaveBeenCalled();
        });

        it('should return 401 when token is invalid', async () => {
            // Arrange
            const invalidToken = 'invalid.jwt.token';
            mockRequest.headers = {
                authorization: `Bearer ${invalidToken}`,
            };

            const error = new Error('Invalid token');
            (authService.verifyToken as jest.Mock).mockRejectedValue(error);

            // Act
            await verifyToken(
                mockRequest as Request,
                mockResponse as Response,
                mockNext
            );

            // Assert
            expect(statusMock).toHaveBeenCalledWith(401);
            expect(jsonMock).toHaveBeenCalledWith({
                error: {
                    code: ErrorCode.INVALID_TOKEN,
                    message: 'Invalid or malformed token',
                },
            });
            expect(mockNext).not.toHaveBeenCalled();
        });
    });

    describe('optionalAuth', () => {
        it('should attach user info to request when valid token is provided', async () => {
            // Arrange
            const validToken = 'valid.jwt.token';
            const userId = 'user-456';
            mockRequest.headers = {
                authorization: `Bearer ${validToken}`,
            };

            (authService.verifyToken as jest.Mock).mockResolvedValue({
                userId,
            });

            // Act
            await optionalAuth(
                mockRequest as Request,
                mockResponse as Response,
                mockNext
            );

            // Assert
            expect(authService.verifyToken).toHaveBeenCalledWith(validToken);
            expect(mockRequest.user).toEqual({
                userId,
                username: '',
            });
            expect(mockNext).toHaveBeenCalled();
            expect(statusMock).not.toHaveBeenCalled();
        });

        it('should allow request to proceed without user info when no token is provided', async () => {
            // Arrange
            mockRequest.headers = {};

            // Act
            await optionalAuth(
                mockRequest as Request,
                mockResponse as Response,
                mockNext
            );

            // Assert
            expect(authService.verifyToken).not.toHaveBeenCalled();
            expect(mockRequest.user).toBeUndefined();
            expect(mockNext).toHaveBeenCalled();
            expect(statusMock).not.toHaveBeenCalled();
        });

        it('should allow request to proceed when Authorization header does not start with Bearer', async () => {
            // Arrange
            mockRequest.headers = {
                authorization: 'InvalidFormat token',
            };

            // Act
            await optionalAuth(
                mockRequest as Request,
                mockResponse as Response,
                mockNext
            );

            // Assert
            expect(authService.verifyToken).not.toHaveBeenCalled();
            expect(mockRequest.user).toBeUndefined();
            expect(mockNext).toHaveBeenCalled();
            expect(statusMock).not.toHaveBeenCalled();
        });

        it('should return 401 when provided token is expired', async () => {
            // Arrange
            const expiredToken = 'expired.jwt.token';
            mockRequest.headers = {
                authorization: `Bearer ${expiredToken}`,
            };

            const error = new Error('Token expired');
            (error as any).code = 'TOKEN_EXPIRED';
            (authService.verifyToken as jest.Mock).mockRejectedValue(error);

            // Act
            await optionalAuth(
                mockRequest as Request,
                mockResponse as Response,
                mockNext
            );

            // Assert
            expect(statusMock).toHaveBeenCalledWith(401);
            expect(jsonMock).toHaveBeenCalledWith({
                error: {
                    code: ErrorCode.TOKEN_EXPIRED,
                    message: 'Token has expired',
                },
            });
            expect(mockNext).not.toHaveBeenCalled();
        });

        it('should return 401 when provided token is invalid', async () => {
            // Arrange
            const invalidToken = 'invalid.jwt.token';
            mockRequest.headers = {
                authorization: `Bearer ${invalidToken}`,
            };

            const error = new Error('Invalid token');
            (authService.verifyToken as jest.Mock).mockRejectedValue(error);

            // Act
            await optionalAuth(
                mockRequest as Request,
                mockResponse as Response,
                mockNext
            );

            // Assert
            expect(statusMock).toHaveBeenCalledWith(401);
            expect(jsonMock).toHaveBeenCalledWith({
                error: {
                    code: ErrorCode.INVALID_TOKEN,
                    message: 'Invalid or malformed token',
                },
            });
            expect(mockNext).not.toHaveBeenCalled();
        });

        it('should handle multiple requests independently', async () => {
            // Test that optionalAuth doesn't leak state between requests

            // First request: with valid token
            const validToken = 'valid.jwt.token';
            const userId = 'user-789';
            mockRequest.headers = {
                authorization: `Bearer ${validToken}`,
            };

            (authService.verifyToken as jest.Mock).mockResolvedValue({
                userId,
            });

            await optionalAuth(
                mockRequest as Request,
                mockResponse as Response,
                mockNext
            );

            expect(mockRequest.user).toEqual({
                userId,
                username: '',
            });

            // Second request: without token (new request object)
            const mockRequest2: Partial<Request> = {
                headers: {},
            };
            const mockNext2 = jest.fn();

            await optionalAuth(
                mockRequest2 as Request,
                mockResponse as Response,
                mockNext2
            );

            expect(mockRequest2.user).toBeUndefined();
            expect(mockNext2).toHaveBeenCalled();
        });
    });

    describe('Integration scenarios', () => {
        it('verifyToken should reject requests that optionalAuth would allow', async () => {
            // Arrange: no token provided
            mockRequest.headers = {};

            // Act with verifyToken
            await verifyToken(
                mockRequest as Request,
                mockResponse as Response,
                mockNext
            );

            // Assert: verifyToken rejects
            expect(statusMock).toHaveBeenCalledWith(401);
            expect(mockNext).not.toHaveBeenCalled();

            // Reset mocks
            jest.clearAllMocks();
            statusMock = jest.fn().mockReturnValue({ json: jsonMock });
            mockResponse.status = statusMock;
            const mockNext2 = jest.fn();

            // Act with optionalAuth
            await optionalAuth(
                mockRequest as Request,
                mockResponse as Response,
                mockNext2
            );

            // Assert: optionalAuth allows
            expect(statusMock).not.toHaveBeenCalled();
            expect(mockNext2).toHaveBeenCalled();
        });
    });
});
