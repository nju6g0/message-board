import { Request, Response, NextFunction } from 'express';
import { Prisma } from '@prisma/client';
import {
    errorMiddleware,
    notFoundHandler,
    AppError,
    formatErrorResponse,
} from './errorMiddleware';
import { ErrorCode } from '../types';

// Mock console methods to avoid cluttering test output
const originalConsoleError = console.error;
const originalConsoleWarn = console.warn;

beforeAll(() => {
    console.error = jest.fn();
    console.warn = jest.fn();
});

afterAll(() => {
    console.error = originalConsoleError;
    console.warn = originalConsoleWarn;
});

describe('errorMiddleware', () => {
    let mockRequest: Partial<Request>;
    let mockResponse: Partial<Response>;
    let mockNext: NextFunction;
    let jsonMock: jest.Mock;
    let statusMock: jest.Mock;

    beforeEach(() => {
        jsonMock = jest.fn();
        statusMock = jest.fn().mockReturnValue({ json: jsonMock });

        mockRequest = {
            method: 'GET',
            path: '/api/test',
            headers: {},
            socket: { remoteAddress: '127.0.0.1' } as any,
        };

        mockResponse = {
            status: statusMock,
        };

        mockNext = jest.fn();

        // Clear mock calls
        jest.clearAllMocks();
    });

    describe('AppError handling', () => {
        it('should handle 400 Bad Request errors', () => {
            const error = new AppError(
                400,
                ErrorCode.INVALID_INPUT,
                'Invalid input data'
            );

            errorMiddleware(
                error,
                mockRequest as Request,
                mockResponse as Response,
                mockNext
            );

            expect(statusMock).toHaveBeenCalledWith(400);
            expect(jsonMock).toHaveBeenCalledWith({
                error: {
                    code: ErrorCode.INVALID_INPUT,
                    message: 'Invalid input data',
                },
            });
        });

        it('should handle 401 Unauthorized errors', () => {
            const error = new AppError(
                401,
                ErrorCode.MISSING_TOKEN,
                'Authorization token is required'
            );

            errorMiddleware(
                error,
                mockRequest as Request,
                mockResponse as Response,
                mockNext
            );

            expect(statusMock).toHaveBeenCalledWith(401);
            expect(jsonMock).toHaveBeenCalledWith({
                error: {
                    code: ErrorCode.MISSING_TOKEN,
                    message: 'Authorization token is required',
                },
            });
        });

        it('should handle 403 Forbidden errors', () => {
            const error = new AppError(
                403,
                ErrorCode.FORBIDDEN,
                'Access denied'
            );

            errorMiddleware(
                error,
                mockRequest as Request,
                mockResponse as Response,
                mockNext
            );

            expect(statusMock).toHaveBeenCalledWith(403);
            expect(jsonMock).toHaveBeenCalledWith({
                error: {
                    code: ErrorCode.FORBIDDEN,
                    message: 'Access denied',
                },
            });
        });

        it('should handle 404 Not Found errors', () => {
            const error = new AppError(
                404,
                ErrorCode.MESSAGE_NOT_FOUND,
                'Message not found'
            );

            errorMiddleware(
                error,
                mockRequest as Request,
                mockResponse as Response,
                mockNext
            );

            expect(statusMock).toHaveBeenCalledWith(404);
            expect(jsonMock).toHaveBeenCalledWith({
                error: {
                    code: ErrorCode.MESSAGE_NOT_FOUND,
                    message: 'Message not found',
                },
            });
        });

        it('should handle 429 Too Many Requests errors', () => {
            const error = new AppError(
                429,
                ErrorCode.RATE_LIMIT_EXCEEDED,
                'Too many requests'
            );

            errorMiddleware(
                error,
                mockRequest as Request,
                mockResponse as Response,
                mockNext
            );

            expect(statusMock).toHaveBeenCalledWith(429);
            expect(jsonMock).toHaveBeenCalledWith({
                error: {
                    code: ErrorCode.RATE_LIMIT_EXCEEDED,
                    message: 'Too many requests',
                },
            });
        });

        it('should handle 500 Internal Server Error', () => {
            const error = new AppError(
                500,
                ErrorCode.INTERNAL_ERROR,
                'Internal server error'
            );

            errorMiddleware(
                error,
                mockRequest as Request,
                mockResponse as Response,
                mockNext
            );

            expect(statusMock).toHaveBeenCalledWith(500);
            expect(jsonMock).toHaveBeenCalledWith({
                error: {
                    code: ErrorCode.INTERNAL_ERROR,
                    message: 'Internal server error',
                },
            });
        });

        it('should include error details when provided', () => {
            const error = new AppError(
                400,
                ErrorCode.INVALID_INPUT,
                'Validation failed',
                { field: 'email', reason: 'Invalid format' }
            );

            errorMiddleware(
                error,
                mockRequest as Request,
                mockResponse as Response,
                mockNext
            );

            expect(jsonMock).toHaveBeenCalledWith({
                error: {
                    code: ErrorCode.INVALID_INPUT,
                    message: 'Validation failed',
                    details: { field: 'email', reason: 'Invalid format' },
                },
            });
        });
    });

    describe('Prisma error handling', () => {
        it('should handle Prisma validation errors', () => {
            const error = new Prisma.PrismaClientValidationError(
                'Invalid input',
                { clientVersion: '5.0.0' }
            );

            errorMiddleware(
                error,
                mockRequest as Request,
                mockResponse as Response,
                mockNext
            );

            expect(statusMock).toHaveBeenCalledWith(400);
            expect(jsonMock).toHaveBeenCalledWith({
                error: {
                    code: ErrorCode.INVALID_INPUT,
                    message: 'Invalid input data',
                    details: expect.any(String),
                },
            });
        });

        it('should handle Prisma unique constraint violations (P2002)', () => {
            const error = new Prisma.PrismaClientKnownRequestError(
                'Unique constraint failed',
                {
                    code: 'P2002',
                    clientVersion: '5.0.0',
                    meta: { target: ['email'] },
                }
            );

            errorMiddleware(
                error,
                mockRequest as Request,
                mockResponse as Response,
                mockNext
            );

            expect(statusMock).toHaveBeenCalledWith(400);
            expect(jsonMock).toHaveBeenCalledWith({
                error: {
                    code: ErrorCode.INVALID_INPUT,
                    message: 'A record with this value already exists',
                    details: { field: ['email'] },
                },
            });
        });

        it('should handle Prisma foreign key constraint violations (P2003)', () => {
            const error = new Prisma.PrismaClientKnownRequestError(
                'Foreign key constraint failed',
                {
                    code: 'P2003',
                    clientVersion: '5.0.0',
                    meta: { field_name: 'userId' },
                }
            );

            errorMiddleware(
                error,
                mockRequest as Request,
                mockResponse as Response,
                mockNext
            );

            expect(statusMock).toHaveBeenCalledWith(400);
            expect(jsonMock).toHaveBeenCalledWith({
                error: {
                    code: ErrorCode.INVALID_INPUT,
                    message: 'Referenced record does not exist',
                    details: { field: 'userId' },
                },
            });
        });

        it('should handle Prisma record not found errors (P2025)', () => {
            const error = new Prisma.PrismaClientKnownRequestError(
                'Record not found',
                {
                    code: 'P2025',
                    clientVersion: '5.0.0',
                }
            );

            errorMiddleware(
                error,
                mockRequest as Request,
                mockResponse as Response,
                mockNext
            );

            expect(statusMock).toHaveBeenCalledWith(404);
            expect(jsonMock).toHaveBeenCalledWith({
                error: {
                    code: ErrorCode.MESSAGE_NOT_FOUND,
                    message: 'Record not found',
                },
            });
        });

        it('should handle other Prisma errors as database errors', () => {
            const error = new Prisma.PrismaClientKnownRequestError(
                'Database error',
                {
                    code: 'P2010',
                    clientVersion: '5.0.0',
                }
            );

            errorMiddleware(
                error,
                mockRequest as Request,
                mockResponse as Response,
                mockNext
            );

            expect(statusMock).toHaveBeenCalledWith(500);
            expect(jsonMock).toHaveBeenCalledWith({
                error: {
                    code: ErrorCode.DATABASE_ERROR,
                    message: 'Database operation failed',
                    details: 'P2010',
                },
            });
        });
    });

    describe('JWT error handling', () => {
        it('should handle JsonWebTokenError', () => {
            const error = new Error('Invalid token');
            error.name = 'JsonWebTokenError';

            errorMiddleware(
                error,
                mockRequest as Request,
                mockResponse as Response,
                mockNext
            );

            expect(statusMock).toHaveBeenCalledWith(401);
            expect(jsonMock).toHaveBeenCalledWith({
                error: {
                    code: ErrorCode.INVALID_TOKEN,
                    message: 'Invalid or malformed token',
                },
            });
        });

        it('should handle TokenExpiredError', () => {
            const error = new Error('Token expired');
            error.name = 'TokenExpiredError';

            errorMiddleware(
                error,
                mockRequest as Request,
                mockResponse as Response,
                mockNext
            );

            expect(statusMock).toHaveBeenCalledWith(401);
            expect(jsonMock).toHaveBeenCalledWith({
                error: {
                    code: ErrorCode.TOKEN_EXPIRED,
                    message: 'Token has expired',
                },
            });
        });
    });

    describe('Validation error handling', () => {
        it('should handle custom validation errors', () => {
            const error = new Error('Email format is invalid');
            error.name = 'ValidationError';
            (error as any).details = { field: 'email' };

            errorMiddleware(
                error,
                mockRequest as Request,
                mockResponse as Response,
                mockNext
            );

            expect(statusMock).toHaveBeenCalledWith(400);
            expect(jsonMock).toHaveBeenCalledWith({
                error: {
                    code: ErrorCode.INVALID_INPUT,
                    message: 'Email format is invalid',
                    details: { field: 'email' },
                },
            });
        });
    });

    describe('Generic error handling', () => {
        it('should handle unknown errors as internal server errors', () => {
            const error = new Error('Something went wrong');

            errorMiddleware(
                error,
                mockRequest as Request,
                mockResponse as Response,
                mockNext
            );

            expect(statusMock).toHaveBeenCalledWith(500);
            expect(jsonMock).toHaveBeenCalledWith({
                error: {
                    code: ErrorCode.INTERNAL_ERROR,
                    message: 'An unexpected error occurred',
                },
            });
        });
    });

    describe('Error logging', () => {
        it('should log 4xx errors as warnings', () => {
            const error = new AppError(
                400,
                ErrorCode.INVALID_INPUT,
                'Invalid input'
            );

            errorMiddleware(
                error,
                mockRequest as Request,
                mockResponse as Response,
                mockNext
            );

            expect(console.warn).toHaveBeenCalledWith(
                'Client Error:',
                expect.objectContaining({
                    statusCode: 400,
                    message: 'Invalid input',
                })
            );
        });

        it('should log 5xx errors with stack trace', () => {
            const error = new AppError(
                500,
                ErrorCode.INTERNAL_ERROR,
                'Internal error'
            );

            errorMiddleware(
                error,
                mockRequest as Request,
                mockResponse as Response,
                mockNext
            );

            expect(console.error).toHaveBeenCalledWith(
                'Server Error:',
                expect.objectContaining({
                    statusCode: 500,
                    message: 'Internal error',
                    stack: expect.any(String),
                })
            );
        });

        it('should include user ID in logs when available', () => {
            mockRequest.user = { userId: 'user-123', username: 'testuser' };

            const error = new AppError(
                400,
                ErrorCode.INVALID_INPUT,
                'Invalid input'
            );

            errorMiddleware(
                error,
                mockRequest as Request,
                mockResponse as Response,
                mockNext
            );

            expect(console.warn).toHaveBeenCalledWith(
                'Client Error:',
                expect.objectContaining({
                    userId: 'user-123',
                })
            );
        });

        it('should include IP address in logs', () => {
            mockRequest.headers = { 'x-forwarded-for': '192.168.1.1' };

            const error = new AppError(
                400,
                ErrorCode.INVALID_INPUT,
                'Invalid input'
            );

            errorMiddleware(
                error,
                mockRequest as Request,
                mockResponse as Response,
                mockNext
            );

            expect(console.warn).toHaveBeenCalledWith(
                'Client Error:',
                expect.objectContaining({
                    ip: '192.168.1.1',
                })
            );
        });
    });
});

describe('notFoundHandler', () => {
    let mockRequest: Partial<Request>;
    let mockResponse: Partial<Response>;
    let mockNext: NextFunction;

    beforeEach(() => {
        mockRequest = {
            method: 'GET',
            path: '/api/nonexistent',
        };

        mockResponse = {};
        mockNext = jest.fn();
    });

    it('should create a 404 error and pass it to next', () => {
        notFoundHandler(
            mockRequest as Request,
            mockResponse as Response,
            mockNext
        );

        expect(mockNext).toHaveBeenCalledWith(
            expect.objectContaining({
                statusCode: 404,
                code: ErrorCode.MESSAGE_NOT_FOUND,
                message: 'Route GET /api/nonexistent not found',
            })
        );
    });
});

describe('formatErrorResponse', () => {
    it('should format AppError correctly', () => {
        const error = new AppError(
            400,
            ErrorCode.INVALID_INPUT,
            'Invalid input',
            { field: 'email' }
        );

        const response = formatErrorResponse(error);

        expect(response).toEqual({
            error: {
                code: ErrorCode.INVALID_INPUT,
                message: 'Invalid input',
                details: { field: 'email' },
            },
        });
    });

    it('should format Prisma validation error correctly', () => {
        const error = new Prisma.PrismaClientValidationError(
            'Validation failed',
            { clientVersion: '5.0.0' }
        );

        const response = formatErrorResponse(error);

        expect(response).toEqual({
            error: {
                code: ErrorCode.INVALID_INPUT,
                message: 'Invalid input data',
                details: expect.any(String),
            },
        });
    });

    it('should format JWT error correctly', () => {
        const error = new Error('Invalid token');
        error.name = 'JsonWebTokenError';

        const response = formatErrorResponse(error);

        expect(response).toEqual({
            error: {
                code: ErrorCode.INVALID_TOKEN,
                message: 'Invalid or malformed token',
            },
        });
    });

    it('should format unknown error as internal error', () => {
        const error = new Error('Unknown error');

        const response = formatErrorResponse(error);

        expect(response).toEqual({
            error: {
                code: ErrorCode.INTERNAL_ERROR,
                message: 'An unexpected error occurred',
            },
        });
    });
});
