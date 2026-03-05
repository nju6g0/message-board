import { Router, Request, Response, NextFunction } from 'express';
import { BookmarkService } from '../services/BookmarkService';
import { verifyToken } from '../middleware/authMiddleware';

const router = Router();
const bookmarkService = new BookmarkService();

/**
 * POST /api/bookmarks/:messageId
 * Add a bookmark
 */
router.post('/:messageId', verifyToken, async (req: Request, res: Response, next: NextFunction) => {
    try {
        const { messageId } = req.params;
        const userId = req.user!.userId;

        const bookmark = await bookmarkService.addBookmark(userId, messageId);

        res.status(201).json(bookmark);
    } catch (error) {
        next(error);
    }
});

/**
 * DELETE /api/bookmarks/:messageId
 * Remove a bookmark
 */
router.delete('/:messageId', verifyToken, async (req: Request, res: Response, next: NextFunction) => {
    try {
        const { messageId } = req.params;
        const userId = req.user!.userId;

        await bookmarkService.removeBookmark(userId, messageId);

        res.status(204).send();
    } catch (error) {
        next(error);
    }
});

/**
 * GET /api/bookmarks
 * Get user's bookmarks
 */
router.get('/', verifyToken, async (req: Request, res: Response, next: NextFunction) => {
    try {
        const userId = req.user!.userId;
        const page = parseInt(req.query.page as string) || 1;
        const limit = parseInt(req.query.limit as string) || 20;

        const result = await bookmarkService.getBookmarks(userId, page, limit);

        res.status(200).json(result);
    } catch (error) {
        next(error);
    }
});

export default router;
