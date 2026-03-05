import { Request, Response, NextFunction } from 'express';
import { authService } from '../services/AuthService';
import { ErrorCode } from '../types';

/**
 * Middleware to verify JWT token and attach user info to request
 * Requires a valid JWT token in the Authorization header
 * Returns 401 if token is missing or invalid
 */
export const verifyToken = async (
    req: Request,
    res: Response,
    next: NextFunction
): Promise<void> => {
    try {
        // Extract token from Authorization header
        const authHeader = req.headers.authorization;

        if (!authHeader || !authHeader.startsWith('Bearer ')) {
            res.status(401).json({
                error: {
                    code: ErrorCode.MISSING_TOKEN,
                    message: 'Authorization token is required',
                },
            });
            return;
        }

        const token = authHeader.substring(7); // Remove 'Bearer ' prefix

        // Verify token
        const decoded = await authService.verifyToken(token);

        // Attach user info to request
        req.user = {
            userId: decoded.userId,
            username: '', // Will be populated if needed
        };

        next();
    } catch (error: any) {
        // Handle token verification errors
        if (error.code === 'TOKEN_EXPIRED') {
            res.status(401).json({
                error: {
                    code: ErrorCode.TOKEN_EXPIRED,
                    message: 'Token has expired',
                },
            });
            return;
        }

        res.status(401).json({
            error: {
                code: ErrorCode.INVALID_TOKEN,
                message: 'Invalid or malformed token',
            },
        });
    }
};

/**
 * Middleware for optional authentication
 * Allows requests without token to proceed
 * If token is provided and valid, attaches user info to request
 * If token is provided but invalid, returns 401
 */
export const optionalAuth = async (
    req: Request,
    res: Response,
    next: NextFunction
): Promise<void> => {
    try {
        // Extract token from Authorization header
        const authHeader = req.headers.authorization;

        // If no token provided, allow request to proceed without user info
        if (!authHeader || !authHeader.startsWith('Bearer ')) {
            next();
            return;
        }

        const token = authHeader.substring(7); // Remove 'Bearer ' prefix

        // Verify token
        const decoded = await authService.verifyToken(token);

        // Attach user info to request
        req.user = {
            userId: decoded.userId,
            username: '', // Will be populated if needed
        };

        next();
    } catch (error: any) {
        // If token is provided but invalid, return error
        if (error.code === 'TOKEN_EXPIRED') {
            res.status(401).json({
                error: {
                    code: ErrorCode.TOKEN_EXPIRED,
                    message: 'Token has expired',
                },
            });
            return;
        }

        res.status(401).json({
            error: {
                code: ErrorCode.INVALID_TOKEN,
                message: 'Invalid or malformed token',
            },
        });
    }
};
