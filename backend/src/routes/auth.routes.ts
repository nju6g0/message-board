import { Router, Request, Response, NextFunction } from 'express';
import { authService } from '../services/AuthService';
import { ErrorCode } from '../types';
import { AppError } from '../middleware/errorMiddleware';

const router = Router();

/**
 * POST /api/auth/register
 * Register a new user
 */
router.post('/register', async (req: Request, res: Response, next: NextFunction) => {
    try {
        const { username, email, password } = req.body;

        // Validate input
        if (!username || !email || !password) {
            throw new AppError(400, ErrorCode.MISSING_FIELD, 'Username, email, and password are required');
        }

        // Register user
        const result = await authService.register(username, email, password);

        res.status(201).json({
            userId: result.user.userId,
            username: result.user.username,
            token: result.token,
        });
    } catch (error) {
        next(error);
    }
});

/**
 * POST /api/auth/login
 * Login user
 */
router.post('/login', async (req: Request, res: Response, next: NextFunction) => {
    try {
        const { email, password } = req.body;

        // Validate input
        if (!email || !password) {
            throw new AppError(400, ErrorCode.MISSING_FIELD, 'Email and password are required');
        }

        // Login user
        const result = await authService.login(email, password);

        res.status(200).json({
            userId: result.user.userId,
            username: result.user.username,
            token: result.token,
        });
    } catch (error) {
        next(error);
    }
});

export default router;
