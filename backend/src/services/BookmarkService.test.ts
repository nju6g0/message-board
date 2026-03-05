import { BookmarkService } from './BookmarkService';
import { prisma } from '../utils/db';

describe('BookmarkService', () => {
    let bookmarkService: BookmarkService;
    let testUserId: string;
    let testMessageId: string;

    beforeAll(async () => {
        bookmarkService = new BookmarkService();

        // Create a test user
        const user = await prisma.user.create({
            data: {
                username: 'bookmarkTestUser',
                email: 'bookmark@test.com',
                passwordHash: 'hashedpassword',
            },
        });
        testUserId = user.userId;

        // Create a test message
        const message = await prisma.message.create({
            data: {
                content: 'Test message for bookmarking',
                nickname: 'TestUser',
                isAnonymous: false,
                isPrivate: false,
                userId: testUserId,
            },
        });
        testMessageId = message.messageId;
    });

    afterAll(async () => {
        // Clean up test data
        await prisma.bookmark.deleteMany({
            where: { userId: testUserId },
        });
        await prisma.message.deleteMany({
            where: { userId: testUserId },
        });
        await prisma.user.delete({
            where: { userId: testUserId },
        });
        await prisma.$disconnect();
    });

    afterEach(async () => {
        // Clean up bookmarks after each test
        await prisma.bookmark.deleteMany({
            where: { userId: testUserId },
        });
    });

    describe('addBookmark', () => {
        it('should create a new bookmark', async () => {
            const bookmark = await bookmarkService.addBookmark(testUserId, testMessageId);

            expect(bookmark).toBeDefined();
            expect(bookmark.bookmarkId).toBeDefined();
            expect(bookmark.userId).toBe(testUserId);
            expect(bookmark.messageId).toBe(testMessageId);
            expect(bookmark.createdAt).toBeInstanceOf(Date);
        });

        it('should handle duplicate bookmarks (idempotent)', async () => {
            // Add bookmark first time
            const bookmark1 = await bookmarkService.addBookmark(testUserId, testMessageId);

            // Add bookmark second time (should return existing bookmark)
            const bookmark2 = await bookmarkService.addBookmark(testUserId, testMessageId);

            expect(bookmark1.bookmarkId).toBe(bookmark2.bookmarkId);
            expect(bookmark1.createdAt).toEqual(bookmark2.createdAt);

            // Verify only one bookmark exists in database
            const bookmarks = await prisma.bookmark.findMany({
                where: {
                    userId: testUserId,
                    messageId: testMessageId,
                },
            });
            expect(bookmarks).toHaveLength(1);
        });

        it('should throw error when message does not exist', async () => {
            const nonExistentMessageId = '00000000-0000-0000-0000-000000000000';

            await expect(
                bookmarkService.addBookmark(testUserId, nonExistentMessageId)
            ).rejects.toThrow('Message not found');
        });
    });

    describe('removeBookmark', () => {
        it('should remove an existing bookmark', async () => {
            // Create a bookmark first
            await bookmarkService.addBookmark(testUserId, testMessageId);

            // Verify bookmark exists
            let isBookmarked = await bookmarkService.isBookmarked(testUserId, testMessageId);
            expect(isBookmarked).toBe(true);

            // Remove the bookmark
            await bookmarkService.removeBookmark(testUserId, testMessageId);

            // Verify bookmark is removed
            isBookmarked = await bookmarkService.isBookmarked(testUserId, testMessageId);
            expect(isBookmarked).toBe(false);
        });

        it('should be idempotent when bookmark does not exist', async () => {
            // Try to remove a non-existent bookmark (should not throw error)
            await expect(
                bookmarkService.removeBookmark(testUserId, testMessageId)
            ).resolves.not.toThrow();
        });
    });

    describe('getBookmarks', () => {
        it('should return empty list when user has no bookmarks', async () => {
            const result = await bookmarkService.getBookmarks(testUserId, 1, 20);

            expect(result.bookmarks).toEqual([]);
            expect(result.pagination.currentPage).toBe(1);
            expect(result.pagination.totalPages).toBe(0);
            expect(result.pagination.totalCount).toBe(0);
        });

        it('should return user bookmarks with message details', async () => {
            // Create a bookmark
            await bookmarkService.addBookmark(testUserId, testMessageId);

            const result = await bookmarkService.getBookmarks(testUserId, 1, 20);

            expect(result.bookmarks).toHaveLength(1);
            expect(result.bookmarks[0].bookmarkId).toBeDefined();
            expect(result.bookmarks[0].message.messageId).toBe(testMessageId);
            expect(result.bookmarks[0].message.content).toBe('Test message for bookmarking');
            expect(result.bookmarks[0].message.isBookmarked).toBe(true);
            expect(result.bookmarks[0].createdAt).toBeInstanceOf(Date);
        });

        it('should paginate bookmarks correctly', async () => {
            // Create multiple messages and bookmarks
            const messages = [];
            for (let i = 0; i < 5; i++) {
                const message = await prisma.message.create({
                    data: {
                        content: `Test message ${i}`,
                        nickname: 'TestUser',
                        isAnonymous: false,
                        isPrivate: false,
                        userId: testUserId,
                    },
                });
                messages.push(message);
                await bookmarkService.addBookmark(testUserId, message.messageId);
            }

            // Get first page with limit 2
            const page1 = await bookmarkService.getBookmarks(testUserId, 1, 2);
            expect(page1.bookmarks).toHaveLength(2);
            expect(page1.pagination.currentPage).toBe(1);
            expect(page1.pagination.totalPages).toBe(3); // 5 bookmarks / 2 per page = 3 pages
            expect(page1.pagination.totalCount).toBe(5);

            // Get second page
            const page2 = await bookmarkService.getBookmarks(testUserId, 2, 2);
            expect(page2.bookmarks).toHaveLength(2);
            expect(page2.pagination.currentPage).toBe(2);

            // Get third page
            const page3 = await bookmarkService.getBookmarks(testUserId, 3, 2);
            expect(page3.bookmarks).toHaveLength(1);
            expect(page3.pagination.currentPage).toBe(3);

            // Clean up
            for (const message of messages) {
                await prisma.message.delete({ where: { messageId: message.messageId } });
            }
        });

        it('should sort bookmarks by creation time (newest first)', async () => {
            // Create multiple messages and bookmarks with delays
            const message1 = await prisma.message.create({
                data: {
                    content: 'First message',
                    nickname: 'TestUser',
                    isAnonymous: false,
                    isPrivate: false,
                    userId: testUserId,
                },
            });
            await bookmarkService.addBookmark(testUserId, message1.messageId);

            // Small delay to ensure different timestamps
            await new Promise(resolve => setTimeout(resolve, 10));

            const message2 = await prisma.message.create({
                data: {
                    content: 'Second message',
                    nickname: 'TestUser',
                    isAnonymous: false,
                    isPrivate: false,
                    userId: testUserId,
                },
            });
            await bookmarkService.addBookmark(testUserId, message2.messageId);

            const result = await bookmarkService.getBookmarks(testUserId, 1, 20);

            expect(result.bookmarks).toHaveLength(2);
            // Newest bookmark should be first
            expect(result.bookmarks[0].message.content).toBe('Second message');
            expect(result.bookmarks[1].message.content).toBe('First message');

            // Clean up
            await prisma.message.delete({ where: { messageId: message1.messageId } });
            await prisma.message.delete({ where: { messageId: message2.messageId } });
        });
    });

    describe('isBookmarked', () => {
        it('should return true when message is bookmarked', async () => {
            await bookmarkService.addBookmark(testUserId, testMessageId);

            const isBookmarked = await bookmarkService.isBookmarked(testUserId, testMessageId);
            expect(isBookmarked).toBe(true);
        });

        it('should return false when message is not bookmarked', async () => {
            const isBookmarked = await bookmarkService.isBookmarked(testUserId, testMessageId);
            expect(isBookmarked).toBe(false);
        });
    });

    describe('bookmark round-trip consistency', () => {
        it('should maintain consistency through add and remove operations', async () => {
            // Initially not bookmarked
            let isBookmarked = await bookmarkService.isBookmarked(testUserId, testMessageId);
            expect(isBookmarked).toBe(false);

            // Add bookmark
            await bookmarkService.addBookmark(testUserId, testMessageId);
            isBookmarked = await bookmarkService.isBookmarked(testUserId, testMessageId);
            expect(isBookmarked).toBe(true);

            // Should appear in bookmark list
            let bookmarks = await bookmarkService.getBookmarks(testUserId, 1, 20);
            expect(bookmarks.bookmarks).toHaveLength(1);
            expect(bookmarks.bookmarks[0].message.messageId).toBe(testMessageId);

            // Remove bookmark
            await bookmarkService.removeBookmark(testUserId, testMessageId);
            isBookmarked = await bookmarkService.isBookmarked(testUserId, testMessageId);
            expect(isBookmarked).toBe(false);

            // Should not appear in bookmark list
            bookmarks = await bookmarkService.getBookmarks(testUserId, 1, 20);
            expect(bookmarks.bookmarks).toHaveLength(0);
        });
    });
});
