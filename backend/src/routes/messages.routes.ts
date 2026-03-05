import { Router, Request, Response, NextFunction } from 'express';
import { MessageService } from '../services/MessageService';
import { verifyToken, optionalAuth } from '../middleware/authMiddleware';
import { rateLimitMiddleware } from '../middleware/rateLimitMiddleware';
import { AppError } from '../middleware/errorMiddleware';
import { ErrorCode } from '../types';

const router = Router();
const messageService = new MessageService();

/**
 * POST /api/messages
 * Create a new message (anonymous or authenticated)
 */
router.post('/', optionalAuth, rateLimitMiddleware, async (req: Request, res: Response, next: NextFunction) => {
    try {
        const { content, nickname, isAnonymous, isPrivate, parentId, taggedUserId } = req.body;

        // Validate required fields
        if (!content || !nickname) {
            throw new AppError(400, ErrorCode.MISSING_FIELD, 'Content and nickname are required');
        }

        // Create message
        const message = await messageService.createMessage(
            {
                content,
                nickname,
                isAnonymous,
                isPrivate,
                parentId,
                taggedUserId,
            },
            req.user?.userId
        );

        res.status(201).json(message);
    } catch (error) {
        next(error);
    }
});

/**
 * GET /api/messages
 * Get paginated messages with optional filters
 */
router.get('/', optionalAuth, async (req: Request, res: Response, next: NextFunction) => {
    try {
        const page = parseInt(req.query.page as string) || 1;
        const limit = parseInt(req.query.limit as string) || 20;
        const includeReplies = req.query.includeReplies !== 'false';

        const result = await messageService.getMessages(req.user?.userId, page, limit, includeReplies);

        res.status(200).json(result);
    } catch (error) {
        next(error);
    }
});

/**
 * GET /api/messages/related
 * Get messages related to the authenticated user
 */
router.get('/related', verifyToken, async (req: Request, res: Response, next: NextFunction) => {
    try {
        const page = parseInt(req.query.page as string) || 1;
        const limit = parseInt(req.query.limit as string) || 20;

        const result = await messageService.getRelatedMessages(req.user!.userId, page, limit);

        res.status(200).json(result);
    } catch (error) {
        next(error);
    }
});

/**
 * GET /api/messages/:messageId
 * Get a single message by ID
 */
router.get('/:messageId', optionalAuth, async (req: Request, res: Response, next: NextFunction) => {
    try {
        const { messageId } = req.params;

        const message = await messageService.getMessage(messageId, req.user?.userId);

        res.status(200).json(message);
    } catch (error) {
        next(error);
    }
});

export default router;
