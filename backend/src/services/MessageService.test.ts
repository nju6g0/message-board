import { MessageService } from './MessageService';
import { prisma } from '../utils/db';
import { CreateMessageDto } from '../types';

// Mock Prisma
jest.mock('../utils/db', () => ({
    prisma: {
        message: {
            create: jest.fn(),
            findUnique: jest.fn(),
            findMany: jest.fn(),
            count: jest.fn(),
        },
        user: {
            findUnique: jest.fn(),
        },
        bookmark: {
            findUnique: jest.fn(),
        },
    },
}));

describe('MessageService', () => {
    let messageService: MessageService;

    beforeEach(() => {
        messageService = new MessageService();
        jest.clearAllMocks();
    });

    describe('createMessage', () => {
        describe('Anonymous message creation (Requirement 1.1)', () => {
            it('should create an anonymous message without userId', async () => {
                const messageData: CreateMessageDto = {
                    content: 'Test anonymous message',
                    nickname: 'AnonymousUser',
                };

                const mockCreatedMessage = {
                    messageId: 'msg-123',
                    content: 'Test anonymous message',
                    nickname: 'AnonymousUser',
                    isAnonymous: false,
                    isPrivate: false,
                    userId: null,
                    parentId: null,
                    taggedUserId: null,
                    createdAt: new Date(),
                    updatedAt: new Date(),
                };

                (prisma.message.create as jest.Mock).mockResolvedValue(mockCreatedMessage);

                const result = await messageService.createMessage(messageData);

                expect(result.messageId).toBe('msg-123');
                expect(result.content).toBe('Test anonymous message');
                expect(result.nickname).toBe('AnonymousUser');
                expect(result.isPrivate).toBe(false);
                expect(result.userId).toBeNull();
            });

            it('should set isPrivate to false for anonymous users', async () => {
                const messageData: CreateMessageDto = {
                    content: 'Test message',
                    nickname: 'AnonymousUser',
                    isPrivate: true, // Should be ignored for anonymous users
                };

                const mockCreatedMessage = {
                    messageId: 'msg-123',
                    content: 'Test message',
                    nickname: 'AnonymousUser',
                    isAnonymous: false,
                    isPrivate: false,
                    userId: null,
                    parentId: null,
                    taggedUserId: null,
                    createdAt: new Date(),
                    updatedAt: new Date(),
                };

                (prisma.message.create as jest.Mock).mockResolvedValue(mockCreatedMessage);

                const result = await messageService.createMessage(messageData);

                expect(result.isPrivate).toBe(false);
                expect(prisma.message.create).toHaveBeenCalledWith({
                    data: expect.objectContaining({
                        isPrivate: false,
                    }),
                });
            });
        });

        describe('Real name vs Anonymous mode (Requirements 3.2, 3.3)', () => {
            it('should use registered username for real name mode', async () => {
                const userId = 'user-123';
                const messageData: CreateMessageDto = {
                    content: 'Test message',
                    nickname: 'CustomNickname', // Should be ignored in real name mode
                    isAnonymous: false,
                };

                (prisma.user.findUnique as jest.Mock).mockResolvedValue({
                    userId: 'user-123',
                    username: 'RegisteredUser',
                });

                const mockCreatedMessage = {
                    messageId: 'msg-123',
                    content: 'Test message',
                    nickname: 'RegisteredUser',
                    isAnonymous: false,
                    isPrivate: false,
                    userId: 'user-123',
                    parentId: null,
                    taggedUserId: null,
                    createdAt: new Date(),
                    updatedAt: new Date(),
                };

                (prisma.message.create as jest.Mock).mockResolvedValue(mockCreatedMessage);

                const result = await messageService.createMessage(messageData, userId);

                expect(result.nickname).toBe('RegisteredUser');
                expect(prisma.message.create).toHaveBeenCalledWith({
                    data: expect.objectContaining({
                        nickname: 'RegisteredUser',
                        userId: 'user-123',
                    }),
                });
            });

            it('should use provided nickname for anonymous mode', async () => {
                const userId = 'user-123';
                const messageData: CreateMessageDto = {
                    content: 'Test message',
                    nickname: 'CustomNickname',
                    isAnonymous: true,
                };

                const mockCreatedMessage = {
                    messageId: 'msg-123',
                    content: 'Test message',
                    nickname: 'CustomNickname',
                    isAnonymous: true,
                    isPrivate: false,
                    userId: 'user-123',
                    parentId: null,
                    taggedUserId: null,
                    createdAt: new Date(),
                    updatedAt: new Date(),
                };

                (prisma.message.create as jest.Mock).mockResolvedValue(mockCreatedMessage);

                const result = await messageService.createMessage(messageData, userId);

                expect(result.nickname).toBe('CustomNickname');
                expect(result.isAnonymous).toBe(true);
                expect(prisma.message.create).toHaveBeenCalledWith({
                    data: expect.objectContaining({
                        nickname: 'CustomNickname',
                        isAnonymous: true,
                    }),
                });
            });
        });

        describe('Private/Public mode (Requirement 4.1)', () => {
            it('should allow registered users to create private messages', async () => {
                const userId = 'user-123';
                const messageData: CreateMessageDto = {
                    content: 'Private message',
                    nickname: 'TestUser',
                    isPrivate: true,
                };

                (prisma.user.findUnique as jest.Mock).mockResolvedValue({
                    userId: 'user-123',
                    username: 'TestUser',
                });

                const mockCreatedMessage = {
                    messageId: 'msg-123',
                    content: 'Private message',
                    nickname: 'TestUser',
                    isAnonymous: false,
                    isPrivate: true,
                    userId: 'user-123',
                    parentId: null,
                    taggedUserId: null,
                    createdAt: new Date(),
                    updatedAt: new Date(),
                };

                (prisma.message.create as jest.Mock).mockResolvedValue(mockCreatedMessage);

                const result = await messageService.createMessage(messageData, userId);

                expect(result.isPrivate).toBe(true);
            });
        });

        describe('Reply depth limit (Requirements 9.2, 9.4)', () => {
            it('should create first-level reply correctly', async () => {
                const messageData: CreateMessageDto = {
                    content: 'Reply message',
                    nickname: 'ReplyUser',
                    parentId: 'parent-msg-123',
                };

                // Parent message has no parent (it's a top-level message)
                (prisma.message.findUnique as jest.Mock).mockResolvedValue({
                    messageId: 'parent-msg-123',
                    parentId: null,
                });

                const mockCreatedMessage = {
                    messageId: 'reply-123',
                    content: 'Reply message',
                    nickname: 'ReplyUser',
                    isAnonymous: false,
                    isPrivate: false,
                    userId: null,
                    parentId: 'parent-msg-123',
                    taggedUserId: null,
                    createdAt: new Date(),
                    updatedAt: new Date(),
                };

                (prisma.message.create as jest.Mock).mockResolvedValue(mockCreatedMessage);

                const result = await messageService.createMessage(messageData);

                expect(result.parentId).toBe('parent-msg-123');
            });

            it('should redirect second-level reply to first-level parent', async () => {
                const messageData: CreateMessageDto = {
                    content: 'Second level reply',
                    nickname: 'ReplyUser',
                    parentId: 'second-level-msg-123', // This is a reply to a reply
                };

                // Parent message has a parent (it's a second-level message)
                (prisma.message.findUnique as jest.Mock).mockResolvedValue({
                    messageId: 'second-level-msg-123',
                    parentId: 'first-level-msg-123', // Grandparent
                });

                const mockCreatedMessage = {
                    messageId: 'reply-123',
                    content: 'Second level reply',
                    nickname: 'ReplyUser',
                    isAnonymous: false,
                    isPrivate: false,
                    userId: null,
                    parentId: 'first-level-msg-123', // Should point to grandparent
                    taggedUserId: null,
                    createdAt: new Date(),
                    updatedAt: new Date(),
                };

                (prisma.message.create as jest.Mock).mockResolvedValue(mockCreatedMessage);

                const result = await messageService.createMessage(messageData);

                expect(result.parentId).toBe('first-level-msg-123');
                expect(prisma.message.create).toHaveBeenCalledWith({
                    data: expect.objectContaining({
                        parentId: 'first-level-msg-123',
                    }),
                });
            });

            it('should throw error if parent message not found', async () => {
                const messageData: CreateMessageDto = {
                    content: 'Reply message',
                    nickname: 'ReplyUser',
                    parentId: 'non-existent-msg',
                };

                (prisma.message.findUnique as jest.Mock).mockResolvedValue(null);

                await expect(messageService.createMessage(messageData)).rejects.toThrow('Parent message not found');
            });
        });

        describe('Tagged user validation (Requirement 9.5)', () => {
            it('should validate tagged user exists', async () => {
                const messageData: CreateMessageDto = {
                    content: 'Message with tag',
                    nickname: 'TestUser',
                    taggedUserId: 'tagged-user-123',
                };

                (prisma.user.findUnique as jest.Mock).mockResolvedValue({
                    userId: 'tagged-user-123',
                });

                const mockCreatedMessage = {
                    messageId: 'msg-123',
                    content: 'Message with tag',
                    nickname: 'TestUser',
                    isAnonymous: false,
                    isPrivate: false,
                    userId: null,
                    parentId: null,
                    taggedUserId: 'tagged-user-123',
                    createdAt: new Date(),
                    updatedAt: new Date(),
                };

                (prisma.message.create as jest.Mock).mockResolvedValue(mockCreatedMessage);

                const result = await messageService.createMessage(messageData);

                expect(result.taggedUserId).toBe('tagged-user-123');
            });

            it('should throw error if tagged user not found', async () => {
                const messageData: CreateMessageDto = {
                    content: 'Message with tag',
                    nickname: 'TestUser',
                    taggedUserId: 'non-existent-user',
                };

                (prisma.user.findUnique as jest.Mock).mockResolvedValue(null);

                await expect(messageService.createMessage(messageData)).rejects.toThrow('Tagged user not found');
            });
        });

        describe('Input validation', () => {
            it('should throw error for empty content', async () => {
                const messageData: CreateMessageDto = {
                    content: '',
                    nickname: 'TestUser',
                };

                await expect(messageService.createMessage(messageData)).rejects.toThrow('Content is required');
            });

            it('should throw error for content exceeding 1000 characters', async () => {
                const messageData: CreateMessageDto = {
                    content: 'a'.repeat(1001),
                    nickname: 'TestUser',
                };

                await expect(messageService.createMessage(messageData)).rejects.toThrow('Content must not exceed 1000 characters');
            });

            it('should throw error for empty nickname', async () => {
                const messageData: CreateMessageDto = {
                    content: 'Test message',
                    nickname: '',
                };

                await expect(messageService.createMessage(messageData)).rejects.toThrow('Nickname is required');
            });

            it('should throw error for nickname exceeding 50 characters', async () => {
                const messageData: CreateMessageDto = {
                    content: 'Test message',
                    nickname: 'a'.repeat(51),
                };

                await expect(messageService.createMessage(messageData)).rejects.toThrow('Nickname must not exceed 50 characters');
            });
        });
    });

    describe('getMessages', () => {
        describe('Visibility filtering (Requirements 4.4, 4.5)', () => {
            it('should return only public messages for anonymous users', async () => {
                const mockMessages = [
                    {
                        messageId: 'msg-1',
                        content: 'Public message 1',
                        nickname: 'User1',
                        isAnonymous: false,
                        isPrivate: false,
                        userId: 'user-1',
                        parentId: null,
                        taggedUserId: null,
                        createdAt: new Date('2024-01-01'),
                        updatedAt: new Date('2024-01-01'),
                    },
                    {
                        messageId: 'msg-2',
                        content: 'Public message 2',
                        nickname: 'User2',
                        isAnonymous: false,
                        isPrivate: false,
                        userId: 'user-2',
                        parentId: null,
                        taggedUserId: null,
                        createdAt: new Date('2024-01-02'),
                        updatedAt: new Date('2024-01-02'),
                    },
                ];

                (prisma.message.count as jest.Mock).mockResolvedValue(2);
                (prisma.message.findMany as jest.Mock).mockResolvedValue(mockMessages);
                (prisma.bookmark.findUnique as jest.Mock).mockResolvedValue(null);

                const result = await messageService.getMessages(undefined, 1, 20, false);

                expect(result.messages).toHaveLength(2);
                expect(result.pagination.totalCount).toBe(2);
                expect(prisma.message.findMany).toHaveBeenCalledWith(
                    expect.objectContaining({
                        where: expect.objectContaining({
                            isPrivate: false,
                        }),
                    })
                );
            });

            it('should return public messages and user own private messages for registered users', async () => {
                const userId = 'user-1';
                const mockMessages = [
                    {
                        messageId: 'msg-1',
                        content: 'Public message',
                        nickname: 'User1',
                        isAnonymous: false,
                        isPrivate: false,
                        userId: 'user-1',
                        parentId: null,
                        taggedUserId: null,
                        createdAt: new Date('2024-01-01'),
                        updatedAt: new Date('2024-01-01'),
                    },
                    {
                        messageId: 'msg-2',
                        content: 'Private message',
                        nickname: 'User1',
                        isAnonymous: false,
                        isPrivate: true,
                        userId: 'user-1',
                        parentId: null,
                        taggedUserId: null,
                        createdAt: new Date('2024-01-02'),
                        updatedAt: new Date('2024-01-02'),
                    },
                ];

                (prisma.message.count as jest.Mock).mockResolvedValue(2);
                (prisma.message.findMany as jest.Mock).mockResolvedValue(mockMessages);
                (prisma.bookmark.findUnique as jest.Mock).mockResolvedValue(null);

                const result = await messageService.getMessages(userId, 1, 20, false);

                expect(result.messages).toHaveLength(2);
                expect(prisma.message.findMany).toHaveBeenCalledWith(
                    expect.objectContaining({
                        where: expect.objectContaining({
                            OR: [
                                { isPrivate: false },
                                { userId, isPrivate: true },
                            ],
                        }),
                    })
                );
            });
        });

        describe('Sorting (Requirement 8.1)', () => {
            it('should sort messages by creation time (newest first)', async () => {
                const mockMessages = [
                    {
                        messageId: 'msg-2',
                        content: 'Newer message',
                        nickname: 'User2',
                        isAnonymous: false,
                        isPrivate: false,
                        userId: 'user-2',
                        parentId: null,
                        taggedUserId: null,
                        createdAt: new Date('2024-01-02'),
                        updatedAt: new Date('2024-01-02'),
                    },
                    {
                        messageId: 'msg-1',
                        content: 'Older message',
                        nickname: 'User1',
                        isAnonymous: false,
                        isPrivate: false,
                        userId: 'user-1',
                        parentId: null,
                        taggedUserId: null,
                        createdAt: new Date('2024-01-01'),
                        updatedAt: new Date('2024-01-01'),
                    },
                ];

                (prisma.message.count as jest.Mock).mockResolvedValue(2);
                (prisma.message.findMany as jest.Mock).mockResolvedValue(mockMessages);
                (prisma.bookmark.findUnique as jest.Mock).mockResolvedValue(null);

                const result = await messageService.getMessages(undefined, 1, 20, false);

                expect(prisma.message.findMany).toHaveBeenCalledWith(
                    expect.objectContaining({
                        orderBy: { createdAt: 'desc' },
                    })
                );
                expect(result.messages[0].messageId).toBe('msg-2');
                expect(result.messages[1].messageId).toBe('msg-1');
            });
        });

        describe('Pagination', () => {
            it('should paginate results correctly', async () => {
                (prisma.message.count as jest.Mock).mockResolvedValue(50);
                (prisma.message.findMany as jest.Mock).mockResolvedValue([]);
                (prisma.bookmark.findUnique as jest.Mock).mockResolvedValue(null);

                const result = await messageService.getMessages(undefined, 2, 20, false);

                expect(result.pagination.currentPage).toBe(2);
                expect(result.pagination.totalPages).toBe(3);
                expect(result.pagination.totalCount).toBe(50);
                expect(prisma.message.findMany).toHaveBeenCalledWith(
                    expect.objectContaining({
                        skip: 20,
                        take: 20,
                    })
                );
            });

            it('should limit page size to 100', async () => {
                (prisma.message.count as jest.Mock).mockResolvedValue(200);
                (prisma.message.findMany as jest.Mock).mockResolvedValue([]);
                (prisma.bookmark.findUnique as jest.Mock).mockResolvedValue(null);

                await messageService.getMessages(undefined, 1, 150, false);

                expect(prisma.message.findMany).toHaveBeenCalledWith(
                    expect.objectContaining({
                        take: 100,
                    })
                );
            });
        });

        describe('Include replies (Requirement 9.3)', () => {
            it('should include replies when includeReplies is true', async () => {
                const mockMessages = [
                    {
                        messageId: 'msg-1',
                        content: 'Main message',
                        nickname: 'User1',
                        isAnonymous: false,
                        isPrivate: false,
                        userId: 'user-1',
                        parentId: null,
                        taggedUserId: null,
                        createdAt: new Date('2024-01-01'),
                        updatedAt: new Date('2024-01-01'),
                        replies: [
                            {
                                messageId: 'reply-1',
                                content: 'Reply message',
                                nickname: 'User2',
                                isAnonymous: false,
                                isPrivate: false,
                                userId: 'user-2',
                                parentId: 'msg-1',
                                taggedUserId: null,
                                createdAt: new Date('2024-01-02'),
                                updatedAt: new Date('2024-01-02'),
                                taggedUser: null,
                            },
                        ],
                    },
                ];

                (prisma.message.count as jest.Mock).mockResolvedValue(1);
                (prisma.message.findMany as jest.Mock).mockResolvedValue(mockMessages);
                (prisma.bookmark.findUnique as jest.Mock).mockResolvedValue(null);

                const result = await messageService.getMessages(undefined, 1, 20, true);

                expect(result.messages[0].replies).toBeDefined();
                expect(result.messages[0].replies).toHaveLength(1);
                expect(result.messages[0].replyCount).toBe(1);
            });
        });
    });

    describe('getMessage', () => {
        describe('Access control (Requirements 4.2, 4.3)', () => {
            it('should return public message for any user', async () => {
                const mockMessage = {
                    messageId: 'msg-1',
                    content: 'Public message',
                    nickname: 'User1',
                    isAnonymous: false,
                    isPrivate: false,
                    userId: 'user-1',
                    parentId: null,
                    taggedUserId: null,
                    createdAt: new Date('2024-01-01'),
                    updatedAt: new Date('2024-01-01'),
                    replies: [],
                };

                (prisma.message.findUnique as jest.Mock).mockResolvedValue(mockMessage);
                (prisma.bookmark.findUnique as jest.Mock).mockResolvedValue(null);

                const result = await messageService.getMessage('msg-1', undefined);

                expect(result.messageId).toBe('msg-1');
                expect(result.content).toBe('Public message');
            });

            it('should return private message for creator', async () => {
                const userId = 'user-1';
                const mockMessage = {
                    messageId: 'msg-1',
                    content: 'Private message',
                    nickname: 'User1',
                    isAnonymous: false,
                    isPrivate: true,
                    userId: 'user-1',
                    parentId: null,
                    taggedUserId: null,
                    createdAt: new Date('2024-01-01'),
                    updatedAt: new Date('2024-01-01'),
                    replies: [],
                };

                (prisma.message.findUnique as jest.Mock).mockResolvedValue(mockMessage);
                (prisma.bookmark.findUnique as jest.Mock).mockResolvedValue(null);

                const result = await messageService.getMessage('msg-1', userId);

                expect(result.messageId).toBe('msg-1');
                expect(result.isPrivate).toBe(true);
            });

            it('should throw 403 error for private message accessed by non-creator', async () => {
                const mockMessage = {
                    messageId: 'msg-1',
                    content: 'Private message',
                    nickname: 'User1',
                    isAnonymous: false,
                    isPrivate: true,
                    userId: 'user-1',
                    parentId: null,
                    taggedUserId: null,
                    createdAt: new Date('2024-01-01'),
                    updatedAt: new Date('2024-01-01'),
                    replies: [],
                };

                (prisma.message.findUnique as jest.Mock).mockResolvedValue(mockMessage);

                await expect(messageService.getMessage('msg-1', 'user-2')).rejects.toThrow('Access denied to private message');
            });

            it('should throw 404 error for non-existent message', async () => {
                (prisma.message.findUnique as jest.Mock).mockResolvedValue(null);

                await expect(messageService.getMessage('non-existent', undefined)).rejects.toThrow('Message not found');
            });
        });

        describe('Include replies (Requirement 9.3)', () => {
            it('should include all first-level replies sorted by time', async () => {
                const mockMessage = {
                    messageId: 'msg-1',
                    content: 'Main message',
                    nickname: 'User1',
                    isAnonymous: false,
                    isPrivate: false,
                    userId: 'user-1',
                    parentId: null,
                    taggedUserId: null,
                    createdAt: new Date('2024-01-01'),
                    updatedAt: new Date('2024-01-01'),
                    replies: [
                        {
                            messageId: 'reply-2',
                            content: 'Newer reply',
                            nickname: 'User3',
                            isAnonymous: false,
                            isPrivate: false,
                            userId: 'user-3',
                            parentId: 'msg-1',
                            taggedUserId: null,
                            createdAt: new Date('2024-01-03'),
                            updatedAt: new Date('2024-01-03'),
                            taggedUser: null,
                        },
                        {
                            messageId: 'reply-1',
                            content: 'Older reply',
                            nickname: 'User2',
                            isAnonymous: false,
                            isPrivate: false,
                            userId: 'user-2',
                            parentId: 'msg-1',
                            taggedUserId: null,
                            createdAt: new Date('2024-01-02'),
                            updatedAt: new Date('2024-01-02'),
                            taggedUser: null,
                        },
                    ],
                };

                (prisma.message.findUnique as jest.Mock).mockResolvedValue(mockMessage);
                (prisma.bookmark.findUnique as jest.Mock).mockResolvedValue(null);

                const result = await messageService.getMessage('msg-1', undefined);

                expect(result.replies).toHaveLength(2);
                expect(prisma.message.findUnique).toHaveBeenCalledWith(
                    expect.objectContaining({
                        include: expect.objectContaining({
                            replies: expect.objectContaining({
                                orderBy: { createdAt: 'desc' },
                            }),
                        }),
                    })
                );
            });
        });
    });

    describe('canAccessMessage', () => {
        it('should allow access to public messages for everyone', () => {
            const message = {
                messageId: 'msg-1',
                isPrivate: false,
                userId: 'user-1',
            };

            expect(messageService.canAccessMessage(message, undefined)).toBe(true);
            expect(messageService.canAccessMessage(message, 'user-2')).toBe(true);
        });

        it('should allow access to private messages only for creator', () => {
            const message = {
                messageId: 'msg-1',
                isPrivate: true,
                userId: 'user-1',
            };

            expect(messageService.canAccessMessage(message, 'user-1')).toBe(true);
            expect(messageService.canAccessMessage(message, 'user-2')).toBe(false);
            expect(messageService.canAccessMessage(message, undefined)).toBe(false);
        });
    });

    describe('getRelatedMessages', () => {
        describe('Related messages query (Requirements 6.1, 6.2, 6.3)', () => {
            it('should return messages created by the user', async () => {
                const userId = 'user-1';

                // Mock user messages for finding IDs
                (prisma.message.findMany as jest.Mock).mockResolvedValueOnce([
                    { messageId: 'msg-1' },
                    { messageId: 'msg-2' },
                ]);

                const mockMessages = [
                    {
                        messageId: 'msg-1',
                        content: 'User main message',
                        nickname: 'User1',
                        isAnonymous: false,
                        isPrivate: false,
                        userId: 'user-1',
                        parentId: null,
                        taggedUserId: null,
                        createdAt: new Date('2024-01-01'),
                        updatedAt: new Date('2024-01-01'),
                        parent: null,
                        taggedUser: null,
                    },
                    {
                        messageId: 'msg-2',
                        content: 'User reply message',
                        nickname: 'User1',
                        isAnonymous: false,
                        isPrivate: false,
                        userId: 'user-1',
                        parentId: 'other-msg',
                        taggedUserId: null,
                        createdAt: new Date('2024-01-02'),
                        updatedAt: new Date('2024-01-02'),
                        parent: {
                            messageId: 'other-msg',
                            content: 'Other message',
                            nickname: 'OtherUser',
                            createdAt: new Date('2024-01-01'),
                        },
                        taggedUser: null,
                    },
                ];

                (prisma.message.count as jest.Mock).mockResolvedValue(2);
                (prisma.message.findMany as jest.Mock).mockResolvedValueOnce(mockMessages);

                const result = await messageService.getRelatedMessages(userId, 1, 20);

                expect(result.messages).toHaveLength(2);
                expect(result.messages[0].relationType).toBe('created');
                expect(result.messages[1].relationType).toBe('created');
                expect(result.pagination.totalCount).toBe(2);
            });

            it('should return replies to user messages', async () => {
                const userId = 'user-1';

                // Mock user messages for finding IDs
                (prisma.message.findMany as jest.Mock).mockResolvedValueOnce([
                    { messageId: 'msg-1' },
                ]);

                const mockMessages = [
                    {
                        messageId: 'reply-1',
                        content: 'Reply to user message',
                        nickname: 'User2',
                        isAnonymous: false,
                        isPrivate: false,
                        userId: 'user-2',
                        parentId: 'msg-1',
                        taggedUserId: null,
                        createdAt: new Date('2024-01-02'),
                        updatedAt: new Date('2024-01-02'),
                        parent: {
                            messageId: 'msg-1',
                            content: 'User message',
                            nickname: 'User1',
                            createdAt: new Date('2024-01-01'),
                        },
                        taggedUser: null,
                    },
                ];

                (prisma.message.count as jest.Mock).mockResolvedValue(1);
                (prisma.message.findMany as jest.Mock).mockResolvedValueOnce(mockMessages);

                const result = await messageService.getRelatedMessages(userId, 1, 20);

                expect(result.messages).toHaveLength(1);
                expect(result.messages[0].relationType).toBe('replied');
                expect(result.messages[0].parentMessage).toBeDefined();
                expect(result.messages[0].parentMessage.messageId).toBe('msg-1');
            });

            it('should return messages that tag the user', async () => {
                const userId = 'user-1';

                // Mock user messages for finding IDs
                (prisma.message.findMany as jest.Mock).mockResolvedValueOnce([]);

                const mockMessages = [
                    {
                        messageId: 'msg-1',
                        content: 'Message tagging user',
                        nickname: 'User2',
                        isAnonymous: false,
                        isPrivate: false,
                        userId: 'user-2',
                        parentId: null,
                        taggedUserId: 'user-1',
                        createdAt: new Date('2024-01-01'),
                        updatedAt: new Date('2024-01-01'),
                        parent: null,
                        taggedUser: {
                            userId: 'user-1',
                            username: 'User1',
                        },
                    },
                ];

                (prisma.message.count as jest.Mock).mockResolvedValue(1);
                (prisma.message.findMany as jest.Mock).mockResolvedValueOnce(mockMessages);

                const result = await messageService.getRelatedMessages(userId, 1, 20);

                expect(result.messages).toHaveLength(1);
                expect(result.messages[0].relationType).toBe('tagged');
                expect(result.messages[0].taggedUser).toBeDefined();
                expect(result.messages[0].taggedUser.userId).toBe('user-1');
            });

            it('should return all types of related messages combined', async () => {
                const userId = 'user-1';

                // Mock user messages for finding IDs
                (prisma.message.findMany as jest.Mock).mockResolvedValueOnce([
                    { messageId: 'msg-1' },
                ]);

                const mockMessages = [
                    {
                        messageId: 'msg-1',
                        content: 'User created message',
                        nickname: 'User1',
                        isAnonymous: false,
                        isPrivate: false,
                        userId: 'user-1',
                        parentId: null,
                        taggedUserId: null,
                        createdAt: new Date('2024-01-03'),
                        updatedAt: new Date('2024-01-03'),
                        parent: null,
                        taggedUser: null,
                    },
                    {
                        messageId: 'reply-1',
                        content: 'Reply to user message',
                        nickname: 'User2',
                        isAnonymous: false,
                        isPrivate: false,
                        userId: 'user-2',
                        parentId: 'msg-1',
                        taggedUserId: null,
                        createdAt: new Date('2024-01-02'),
                        updatedAt: new Date('2024-01-02'),
                        parent: {
                            messageId: 'msg-1',
                            content: 'User message',
                            nickname: 'User1',
                            createdAt: new Date('2024-01-01'),
                        },
                        taggedUser: null,
                    },
                    {
                        messageId: 'tagged-1',
                        content: 'Message tagging user',
                        nickname: 'User3',
                        isAnonymous: false,
                        isPrivate: false,
                        userId: 'user-3',
                        parentId: null,
                        taggedUserId: 'user-1',
                        createdAt: new Date('2024-01-01'),
                        updatedAt: new Date('2024-01-01'),
                        parent: null,
                        taggedUser: {
                            userId: 'user-1',
                            username: 'User1',
                        },
                    },
                ];

                (prisma.message.count as jest.Mock).mockResolvedValue(3);
                (prisma.message.findMany as jest.Mock).mockResolvedValueOnce(mockMessages);

                const result = await messageService.getRelatedMessages(userId, 1, 20);

                expect(result.messages).toHaveLength(3);

                const relationTypes = result.messages.map(m => m.relationType);
                expect(relationTypes).toContain('created');
                expect(relationTypes).toContain('replied');
                expect(relationTypes).toContain('tagged');
            });
        });

        describe('Sorting (Requirement 6.4)', () => {
            it('should sort related messages by creation time (newest first)', async () => {
                const userId = 'user-1';

                // Mock user messages for finding IDs
                (prisma.message.findMany as jest.Mock).mockResolvedValueOnce([
                    { messageId: 'msg-1' },
                ]);

                const mockMessages = [
                    {
                        messageId: 'msg-3',
                        content: 'Newest message',
                        nickname: 'User1',
                        isAnonymous: false,
                        isPrivate: false,
                        userId: 'user-1',
                        parentId: null,
                        taggedUserId: null,
                        createdAt: new Date('2024-01-03'),
                        updatedAt: new Date('2024-01-03'),
                        parent: null,
                        taggedUser: null,
                    },
                    {
                        messageId: 'msg-2',
                        content: 'Middle message',
                        nickname: 'User1',
                        isAnonymous: false,
                        isPrivate: false,
                        userId: 'user-1',
                        parentId: null,
                        taggedUserId: null,
                        createdAt: new Date('2024-01-02'),
                        updatedAt: new Date('2024-01-02'),
                        parent: null,
                        taggedUser: null,
                    },
                    {
                        messageId: 'msg-1',
                        content: 'Oldest message',
                        nickname: 'User1',
                        isAnonymous: false,
                        isPrivate: false,
                        userId: 'user-1',
                        parentId: null,
                        taggedUserId: null,
                        createdAt: new Date('2024-01-01'),
                        updatedAt: new Date('2024-01-01'),
                        parent: null,
                        taggedUser: null,
                    },
                ];

                (prisma.message.count as jest.Mock).mockResolvedValue(3);
                (prisma.message.findMany as jest.Mock).mockResolvedValueOnce(mockMessages);

                const result = await messageService.getRelatedMessages(userId, 1, 20);

                expect(prisma.message.findMany).toHaveBeenCalledWith(
                    expect.objectContaining({
                        orderBy: { createdAt: 'desc' },
                    })
                );
                expect(result.messages[0].messageId).toBe('msg-3');
                expect(result.messages[1].messageId).toBe('msg-2');
                expect(result.messages[2].messageId).toBe('msg-1');
            });
        });

        describe('Pagination', () => {
            it('should paginate related messages correctly', async () => {
                const userId = 'user-1';

                // Mock user messages for finding IDs
                (prisma.message.findMany as jest.Mock).mockResolvedValueOnce([
                    { messageId: 'msg-1' },
                ]);

                (prisma.message.count as jest.Mock).mockResolvedValue(50);
                (prisma.message.findMany as jest.Mock).mockResolvedValueOnce([]);

                const result = await messageService.getRelatedMessages(userId, 2, 20);

                expect(result.pagination.currentPage).toBe(2);
                expect(result.pagination.totalPages).toBe(3);
                expect(result.pagination.totalCount).toBe(50);
                expect(prisma.message.findMany).toHaveBeenCalledWith(
                    expect.objectContaining({
                        skip: 20,
                        take: 20,
                    })
                );
            });

            it('should limit page size to 100', async () => {
                const userId = 'user-1';

                // Mock user messages for finding IDs
                (prisma.message.findMany as jest.Mock).mockResolvedValueOnce([]);

                (prisma.message.count as jest.Mock).mockResolvedValue(200);
                (prisma.message.findMany as jest.Mock).mockResolvedValueOnce([]);

                await messageService.getRelatedMessages(userId, 1, 150);

                expect(prisma.message.findMany).toHaveBeenCalledWith(
                    expect.objectContaining({
                        take: 100,
                    })
                );
            });
        });

        describe('Query structure', () => {
            it('should query with correct OR conditions', async () => {
                const userId = 'user-1';

                // Mock user messages for finding IDs
                (prisma.message.findMany as jest.Mock).mockResolvedValueOnce([
                    { messageId: 'msg-1' },
                    { messageId: 'msg-2' },
                ]);

                (prisma.message.count as jest.Mock).mockResolvedValue(0);
                (prisma.message.findMany as jest.Mock).mockResolvedValueOnce([]);

                await messageService.getRelatedMessages(userId, 1, 20);

                // Verify count was called with correct OR conditions
                expect(prisma.message.count).toHaveBeenCalledWith({
                    where: {
                        OR: [
                            { userId: 'user-1' },
                            { parentId: { in: ['msg-1', 'msg-2'] } },
                            { taggedUserId: 'user-1' },
                        ],
                    },
                });

                // Verify findMany was called with correct OR conditions
                expect(prisma.message.findMany).toHaveBeenCalledWith(
                    expect.objectContaining({
                        where: {
                            OR: [
                                { userId: 'user-1' },
                                { parentId: { in: ['msg-1', 'msg-2'] } },
                                { taggedUserId: 'user-1' },
                            ],
                        },
                    })
                );
            });
        });
    });
});

