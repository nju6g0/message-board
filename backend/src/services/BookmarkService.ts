import { prisma } from '../utils/db';
import { Bookmark, ErrorCode } from '../types';

/**
 * BookmarkService handles all bookmark-related business logic
 * Implements requirements: 5.1, 5.2, 5.3
 */
export class BookmarkService {
    /**
     * Add a bookmark for a message
     * 
     * Requirements:
     * - 5.1: Create bookmark association between user and message
     * - Handles duplicate bookmarks (idempotent operation)
     * 
     * @param userId - User ID
     * @param messageId - Message ID to bookmark
     * @returns Created or existing bookmark
     */
    async addBookmark(userId: string, messageId: string): Promise<Bookmark> {
        // Validate that the message exists
        const message = await prisma.message.findUnique({
            where: { messageId },
            select: { messageId: true }
        });

        if (!message) {
            throw this.createError(ErrorCode.MESSAGE_NOT_FOUND, 'Message not found', 404);
        }

        // Check if bookmark already exists (handle duplicate bookmarks)
        const existingBookmark = await prisma.bookmark.findUnique({
            where: {
                userId_messageId: {
                    userId,
                    messageId,
                },
            },
        });

        // If bookmark already exists, return it (idempotent operation)
        if (existingBookmark) {
            return this.mapToBookmark(existingBookmark);
        }

        // Create new bookmark
        const bookmark = await prisma.bookmark.create({
            data: {
                userId,
                messageId,
            },
        });

        return this.mapToBookmark(bookmark);
    }

    /**
     * Remove a bookmark
     * 
     * Requirements:
     * - 5.2: Remove bookmark association between user and message
     * 
     * @param userId - User ID
     * @param messageId - Message ID to unbookmark
     */
    async removeBookmark(userId: string, messageId: string): Promise<void> {
        // Check if bookmark exists
        const bookmark = await prisma.bookmark.findUnique({
            where: {
                userId_messageId: {
                    userId,
                    messageId,
                },
            },
        });

        // If bookmark doesn't exist, operation is idempotent (no error)
        if (!bookmark) {
            return;
        }

        // Delete the bookmark
        await prisma.bookmark.delete({
            where: {
                userId_messageId: {
                    userId,
                    messageId,
                },
            },
        });
    }

    /**
     * Get user's bookmarks with pagination
     * 
     * Requirements:
     * - 5.3: Return all bookmarked messages for the user
     * 
     * @param userId - User ID
     * @param page - Page number (1-indexed)
     * @param limit - Number of bookmarks per page
     * @returns Paginated bookmarks with message details
     */
    async getBookmarks(
        userId: string,
        page: number = 1,
        limit: number = 20
    ): Promise<{
        bookmarks: Array<{
            bookmarkId: string;
            message: any;
            createdAt: Date;
        }>;
        pagination: {
            currentPage: number;
            totalPages: number;
            totalCount: number;
        };
    }> {
        // Validate pagination parameters
        const validPage = Math.max(1, page);
        const validLimit = Math.min(Math.max(1, limit), 100);
        const skip = (validPage - 1) * validLimit;

        // Get total count for pagination
        const totalCount = await prisma.bookmark.count({
            where: { userId },
        });
        const totalPages = Math.ceil(totalCount / validLimit);

        // Fetch bookmarks with message details, sorted by bookmark creation time (newest first)
        const bookmarks = await prisma.bookmark.findMany({
            where: { userId },
            orderBy: { createdAt: 'desc' },
            skip,
            take: validLimit,
            include: {
                message: {
                    include: {
                        replies: {
                            orderBy: { createdAt: 'desc' },
                            include: {
                                taggedUser: {
                                    select: {
                                        userId: true,
                                        username: true,
                                    },
                                },
                            },
                        },
                    },
                },
            },
        });

        // Map bookmarks to response format
        const mappedBookmarks = bookmarks.map((bookmark: any) => ({
            bookmarkId: bookmark.bookmarkId,
            message: {
                messageId: bookmark.message.messageId,
                userId: bookmark.message.userId,
                parentId: bookmark.message.parentId,
                taggedUserId: bookmark.message.taggedUserId,
                content: bookmark.message.content,
                nickname: bookmark.message.nickname,
                isAnonymous: bookmark.message.isAnonymous,
                isPrivate: bookmark.message.isPrivate,
                createdAt: bookmark.message.createdAt,
                updatedAt: bookmark.message.updatedAt,
                replyCount: bookmark.message.replies?.length || 0,
                isBookmarked: true, // Always true in bookmark list
                replies: bookmark.message.replies?.map((reply: any) => ({
                    messageId: reply.messageId,
                    userId: reply.userId,
                    parentId: reply.parentId,
                    taggedUserId: reply.taggedUserId,
                    content: reply.content,
                    nickname: reply.nickname,
                    isAnonymous: reply.isAnonymous,
                    isPrivate: reply.isPrivate,
                    createdAt: reply.createdAt,
                    updatedAt: reply.updatedAt,
                    taggedUser: reply.taggedUser || null,
                })),
            },
            createdAt: bookmark.createdAt,
        }));

        return {
            bookmarks: mappedBookmarks,
            pagination: {
                currentPage: validPage,
                totalPages,
                totalCount,
            },
        };
    }

    /**
     * Check if a message is bookmarked by user
     * 
     * @param userId - User ID
     * @param messageId - Message ID
     * @returns True if bookmarked, false otherwise
     */
    async isBookmarked(userId: string, messageId: string): Promise<boolean> {
        const bookmark = await prisma.bookmark.findUnique({
            where: {
                userId_messageId: {
                    userId,
                    messageId,
                },
            },
        });

        return !!bookmark;
    }

    /**
     * Map Prisma bookmark to Bookmark type
     */
    private mapToBookmark(prismaBookmark: any): Bookmark {
        return {
            bookmarkId: prismaBookmark.bookmarkId,
            userId: prismaBookmark.userId,
            messageId: prismaBookmark.messageId,
            createdAt: prismaBookmark.createdAt,
        };
    }

    /**
     * Create error with status code
     */
    private createError(
        code: ErrorCode,
        message: string,
        statusCode: number
    ): Error & { code: ErrorCode; statusCode: number } {
        const error = new Error(message) as Error & { code: ErrorCode; statusCode: number };
        error.code = code;
        error.statusCode = statusCode;
        return error;
    }
}

export default new BookmarkService();
