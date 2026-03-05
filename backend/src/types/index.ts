// Core type definitions for the message board system

export interface User {
    userId: string;
    username: string;
    email: string;
    passwordHash: string;
    createdAt: Date;
    updatedAt: Date;
}

export interface Message {
    messageId: string;
    userId?: string | null;
    parentId?: string | null;
    taggedUserId?: string | null;
    content: string;
    nickname: string;
    isAnonymous: boolean;
    isPrivate: boolean;
    createdAt: Date;
    updatedAt: Date;
}

export interface Bookmark {
    bookmarkId: string;
    userId: string;
    messageId: string;
    createdAt: Date;
}

export interface CreateMessageDto {
    content: string;
    nickname: string;
    isAnonymous?: boolean;
    isPrivate?: boolean;
    parentId?: string;
    taggedUserId?: string;
}

export interface PaginationParams {
    page: number;
    limit: number;
}

export interface PaginatedResponse<T> {
    data: T[];
    pagination: {
        currentPage: number;
        totalPages: number;
        totalCount: number;
    };
}

export interface TokenPayload {
    userId: string;
    username: string;
    iat?: number;
    exp?: number;
}

export interface ErrorResponse {
    error: {
        code: string;
        message: string;
        details?: any;
    };
}

export enum ErrorCode {
    // Validation errors (400)
    INVALID_INPUT = 'INVALID_INPUT',
    MISSING_FIELD = 'MISSING_FIELD',
    INVALID_EMAIL = 'INVALID_EMAIL',
    PASSWORD_TOO_SHORT = 'PASSWORD_TOO_SHORT',
    CONTENT_TOO_LONG = 'CONTENT_TOO_LONG',

    // Authentication errors (401)
    MISSING_TOKEN = 'MISSING_TOKEN',
    INVALID_TOKEN = 'INVALID_TOKEN',
    TOKEN_EXPIRED = 'TOKEN_EXPIRED',
    INVALID_CREDENTIALS = 'INVALID_CREDENTIALS',

    // Authorization errors (403)
    FORBIDDEN = 'FORBIDDEN',
    INSUFFICIENT_PERMISSIONS = 'INSUFFICIENT_PERMISSIONS',

    // Resource errors (404)
    USER_NOT_FOUND = 'USER_NOT_FOUND',
    MESSAGE_NOT_FOUND = 'MESSAGE_NOT_FOUND',

    // Rate limiting (429)
    RATE_LIMIT_EXCEEDED = 'RATE_LIMIT_EXCEEDED',

    // Server errors (500)
    INTERNAL_ERROR = 'INTERNAL_ERROR',
    DATABASE_ERROR = 'DATABASE_ERROR',
}

// Express Request extension for authenticated requests
declare global {
    namespace Express {
        interface Request {
            user?: {
                userId: string;
                username: string;
            };
        }
    }
}
