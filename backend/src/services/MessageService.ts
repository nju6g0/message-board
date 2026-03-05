import { prisma } from '../utils/db';
import { CreateMessageDto, Message, ErrorCode } from '../types';

/**
 * MessageService handles all message-related business logic
 * Implements requirements: 1.1, 3.1, 3.2, 3.3, 4.1, 9.1, 9.2, 9.4
 */
export class MessageService {
    /**
     * Create a new message (main message or reply)
     * 
     * Requirements:
     * - 1.1: Anonymous message creation
     * - 3.1: Allow registered users to choose real name or anonymous mode
     * - 3.2: Use registered username for real name mode
     * - 3.3: Use provided nickname for anonymous mode
     * - 4.1: Allow private/public mode selection
     * - 9.1: Create reply and associate with parent message
     * - 9.2: Limit reply depth to one level (second-level replies point to first-level parent)
     * - 9.4: Enforce reply depth limit
     * 
     * @param data - Message creation data
     * @param userId - Optional user ID (for registered users)
     * @returns Created message
     */
    async createMessage(data: CreateMessageDto, userId?: string): Promise<Message> {
        // Validate input
        this.validateMessageInput(data);

        // Handle reply depth limit (Requirement 9.2, 9.4)
        let actualParentId = data.parentId;
        if (data.parentId) {
            actualParentId = await this.enforceReplyDepthLimit(data.parentId);
        }

        // Validate tagged user exists if provided (Requirement 9.5)
        if (data.taggedUserId) {
            await this.validateTaggedUser(data.taggedUserId);
        }

        // Determine nickname based on mode (Requirements 3.2, 3.3)
        let nickname = data.nickname;
        const isAnonymous = data.isAnonymous ?? false;

        if (userId && !isAnonymous) {
            // Real name mode: use registered username (Requirement 3.2)
            const user = await prisma.user.findUnique({
                where: { userId },
                select: { username: true }
            });

            if (!user) {
                throw this.createError(ErrorCode.USER_NOT_FOUND, 'User not found', 404);
            }

            nickname = user.username;
        }

        // Handle private/public mode (Requirement 4.1)
        // Anonymous users cannot create private messages
        const isPrivate = userId ? (data.isPrivate ?? false) : false;

        // Create message in database
        const message = await prisma.message.create({
            data: {
                content: data.content,
                nickname,
                isAnonymous,
                isPrivate,
                userId: userId || null,
                parentId: actualParentId || null,
                taggedUserId: data.taggedUserId || null,
            },
        });

        return this.mapToMessage(message);
    }

    /**
     * Enforce reply depth limit
     * If replying to a second-level message, return the first-level parent ID
     * 
     * Requirement 9.2, 9.4: Limit reply depth to one level
     */
    private async enforceReplyDepthLimit(parentId: string): Promise<string> {
        const parentMessage = await prisma.message.findUnique({
            where: { messageId: parentId },
            select: { parentId: true, messageId: true }
        });

        if (!parentMessage) {
            throw this.createError(ErrorCode.MESSAGE_NOT_FOUND, 'Parent message not found', 404);
        }

        // If parent has a parent (it's a second-level message), return the grandparent ID
        if (parentMessage.parentId) {
            return parentMessage.parentId;
        }

        // Otherwise, return the parent ID as-is
        return parentMessage.messageId;
    }

    /**
     * Validate that tagged user exists
     * 
     * Requirement 9.5: Validate tagged user exists
     */
    private async validateTaggedUser(taggedUserId: string): Promise<void> {
        const user = await prisma.user.findUnique({
            where: { userId: taggedUserId },
            select: { userId: true }
        });

        if (!user) {
            throw this.createError(ErrorCode.USER_NOT_FOUND, 'Tagged user not found', 404);
        }
    }

    /**
     * Validate message input
     */
    private validateMessageInput(data: CreateMessageDto): void {
        // Content validation
        if (!data.content || data.content.trim().length === 0) {
            throw this.createError(ErrorCode.MISSING_FIELD, 'Content is required', 400);
        }

        if (data.content.length > 1000) {
            throw this.createError(ErrorCode.CONTENT_TOO_LONG, 'Content must not exceed 1000 characters', 400);
        }

        // Nickname validation
        if (!data.nickname || data.nickname.trim().length === 0) {
            throw this.createError(ErrorCode.MISSING_FIELD, 'Nickname is required', 400);
        }

        if (data.nickname.length > 50) {
            throw this.createError(ErrorCode.INVALID_INPUT, 'Nickname must not exceed 50 characters', 400);
        }
    }

    /**
     * Map Prisma message to Message type
     */
    private mapToMessage(prismaMessage: any): Message {
        return {
            messageId: prismaMessage.messageId,
            userId: prismaMessage.userId,
            parentId: prismaMessage.parentId,
            taggedUserId: prismaMessage.taggedUserId,
            content: prismaMessage.content,
            nickname: prismaMessage.nickname,
            isAnonymous: prismaMessage.isAnonymous,
            isPrivate: prismaMessage.isPrivate,
            createdAt: prismaMessage.createdAt,
            updatedAt: prismaMessage.updatedAt,
        };
    }

    /**
     * Get messages with pagination and visibility filtering
     * 
     * Requirements:
     * - 4.4: Anonymous users only see public messages
     * - 4.5: Registered users see public messages + their own private messages
     * - 8.1: Sort by creation time (newest first)
     * - 9.3: Include replies for each message
     * 
     * @param userId - Optional user ID (for registered users)
     * @param page - Page number (1-indexed)
     * @param limit - Number of messages per page
     * @param includeReplies - Whether to include replies
     * @returns Paginated messages
     */
    async getMessages(
        userId: string | undefined,
        page: number = 1,
        limit: number = 20,
        includeReplies: boolean = true
    ): Promise<{ messages: any[]; pagination: { currentPage: number; totalPages: number; totalCount: number } }> {
        // Validate pagination parameters
        const validPage = Math.max(1, page);
        const validLimit = Math.min(Math.max(1, limit), 100);
        const skip = (validPage - 1) * validLimit;

        // Build visibility filter (Requirements 4.4, 4.5)
        const visibilityFilter = userId
            ? {
                OR: [
                    { isPrivate: false }, // Public messages
                    { userId, isPrivate: true }, // User's own private messages
                ],
            }
            : { isPrivate: false }; // Anonymous users only see public messages

        // Query only main messages (no parent)
        const where = {
            parentId: null,
            ...visibilityFilter,
        };

        // Get total count for pagination
        const totalCount = await prisma.message.count({ where });
        const totalPages = Math.ceil(totalCount / validLimit);

        // Fetch messages with sorting (Requirement 8.1: newest first)
        const messages = await prisma.message.findMany({
            where,
            orderBy: { createdAt: 'desc' },
            skip,
            take: validLimit,
            include: includeReplies
                ? {
                    replies: {
                        orderBy: { createdAt: 'desc' }, // Requirement 8.2: sort replies by time
                        include: {
                            taggedUser: {
                                select: {
                                    userId: true,
                                    username: true,
                                },
                            },
                        },
                    },
                }
                : undefined,
        });

        // Map messages and check bookmark status if user is logged in
        const mappedMessages = await Promise.all(
            messages.map(async (message: any) => {
                const isBookmarked = userId
                    ? await this.isMessageBookmarked(userId, message.messageId)
                    : false;

                return {
                    ...this.mapToMessage(message),
                    replyCount: includeReplies && message.replies ? message.replies.length : 0,
                    isBookmarked,
                    replies: includeReplies && message.replies
                        ? message.replies.map((reply: any) => ({
                            ...this.mapToMessage(reply),
                            taggedUser: reply.taggedUser || null,
                        }))
                        : undefined,
                };
            })
        );

        return {
            messages: mappedMessages,
            pagination: {
                currentPage: validPage,
                totalPages,
                totalCount,
            },
        };
    }

    /**
     * Get a single message by ID
     * 
     * Requirements:
     * - 4.2: Private messages only accessible by creator
     * - 9.3: Include all first-level replies
     * 
     * @param messageId - Message ID
     * @param userId - Optional user ID (for access control)
     * @returns Message with replies
     */
    async getMessage(messageId: string, userId?: string): Promise<any> {
        const message = await prisma.message.findUnique({
            where: { messageId },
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
        });

        if (!message) {
            throw this.createError(ErrorCode.MESSAGE_NOT_FOUND, 'Message not found', 404);
        }

        // Check access permission (Requirement 4.2)
        if (!this.canAccessMessage(message, userId)) {
            throw this.createError(ErrorCode.FORBIDDEN, 'Access denied to private message', 403);
        }

        // Check bookmark status
        const isBookmarked = userId
            ? await this.isMessageBookmarked(userId, message.messageId)
            : false;

        return {
            ...this.mapToMessage(message),
            isBookmarked,
            replies: message.replies.map((reply: any) => ({
                ...this.mapToMessage(reply),
                taggedUser: reply.taggedUser || null,
            })),
        };
    }

    /**
     * Check if user can access a message
     * 
     * Requirements:
     * - 4.2: Private messages only accessible by creator
     * - 4.3: Public messages accessible by all
     * 
     * @param message - Message to check
     * @param userId - Optional user ID
     * @returns True if user can access the message
     */
    canAccessMessage(message: any, userId?: string): boolean {
        // Public messages are accessible by everyone (Requirement 4.3)
        if (!message.isPrivate) {
            return true;
        }

        // Private messages only accessible by creator (Requirement 4.2)
        return message.userId === userId;
    }

    /**
     * Check if a message is bookmarked by user
     * 
     * @param userId - User ID
     * @param messageId - Message ID
     * @returns True if bookmarked
     */
    private async isMessageBookmarked(userId: string, messageId: string): Promise<boolean> {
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
     * Get messages related to a user
     *
     * Requirements:
     * - 6.1: Return all messages created by the user (including main messages and replies)
     * - 6.2: Return all replies to the user's messages
     * - 6.3: Return all messages that tag the user
     * - 6.4: Sort by creation time (newest first)
     *
     * @param userId - User ID
     * @param page - Page number (1-indexed)
     * @param limit - Number of messages per page
     * @returns Paginated related messages
     */
    async getRelatedMessages(
        userId: string,
        page: number = 1,
        limit: number = 20
    ): Promise<{ messages: any[]; pagination: { currentPage: number; totalPages: number; totalCount: number } }> {
        // Validate pagination parameters
        const validPage = Math.max(1, page);
        const validLimit = Math.min(Math.max(1, limit), 100);
        const skip = (validPage - 1) * validLimit;

        // Build query to find related messages
        // 1. Messages created by the user (Requirement 6.1)
        // 2. Replies to the user's messages (Requirement 6.2)
        // 3. Messages that tag the user (Requirement 6.3)

        // First, get all message IDs created by the user
        const userMessages = await prisma.message.findMany({
            where: { userId },
            select: { messageId: true },
        });
        const userMessageIds = userMessages.map(m => m.messageId);

        // Build the OR conditions for related messages
        const relatedConditions = [
            // Messages created by the user (including replies)
            { userId },
            // Replies to user's messages
            { parentId: { in: userMessageIds } },
            // Messages that tag the user
            { taggedUserId: userId },
        ];

        // Get total count for pagination
        const totalCount = await prisma.message.count({
            where: { OR: relatedConditions },
        });
        const totalPages = Math.ceil(totalCount / validLimit);

        // Fetch related messages with sorting (Requirement 6.4: newest first)
        const messages = await prisma.message.findMany({
            where: { OR: relatedConditions },
            orderBy: { createdAt: 'desc' },
            skip,
            take: validLimit,
            include: {
                parent: {
                    select: {
                        messageId: true,
                        content: true,
                        nickname: true,
                        createdAt: true,
                    },
                },
                taggedUser: {
                    select: {
                        userId: true,
                        username: true,
                    },
                },
            },
        });

        // Map messages and determine relation type
        const mappedMessages = messages.map((message: any) => {
            let relationType: 'created' | 'replied' | 'tagged' = 'created';

            // Determine relation type
            if (message.userId === userId) {
                relationType = 'created';
            } else if (userMessageIds.includes(message.parentId)) {
                relationType = 'replied';
            } else if (message.taggedUserId === userId) {
                relationType = 'tagged';
            }

            return {
                ...this.mapToMessage(message),
                relationType,
                parentMessage: message.parent || null,
                taggedUser: message.taggedUser || null,
            };
        });

        return {
            messages: mappedMessages,
            pagination: {
                currentPage: validPage,
                totalPages,
                totalCount,
            },
        };
    }

    /**
     * Create error with status code
     */
    private createError(code: ErrorCode, message: string, statusCode: number): Error & { code: ErrorCode; statusCode: number } {
        const error = new Error(message) as Error & { code: ErrorCode; statusCode: number };
        error.code = code;
        error.statusCode = statusCode;
        return error;
    }
}

export default new MessageService();
