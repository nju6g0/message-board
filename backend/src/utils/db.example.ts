/**
 * Example usage of the database connection utility
 * This file demonstrates how to use the Prisma Client singleton
 */

import { prisma, connectDB, disconnectDB, checkDBHealth } from './db';

/**
 * Example 1: Basic usage - just import and use
 */
async function basicUsage() {
    // The prisma instance is ready to use immediately
    const users = await prisma.user.findMany();
    console.log('Users:', users);
}

/**
 * Example 2: Explicit connection with retry logic
 */
async function explicitConnection() {
    try {
        // Connect with custom retry settings
        await connectDB(5, 2000); // 5 retries, 2 second delay

        // Now perform database operations
        const messageCount = await prisma.message.count();
        console.log('Total messages:', messageCount);
    } catch (error) {
        console.error('Failed to connect to database:', error);
    }
}

/**
 * Example 3: Health check before operations
 */
async function healthCheckExample() {
    const isHealthy = await checkDBHealth();

    if (!isHealthy) {
        console.error('Database is not healthy, skipping operations');
        return;
    }

    // Proceed with database operations
    const bookmarks = await prisma.bookmark.findMany({
        take: 10,
        include: {
            message: true,
            user: true,
        },
    });

    console.log('Recent bookmarks:', bookmarks);
}

/**
 * Example 4: Lambda function handler pattern
 */
export async function lambdaHandler(_event: any) {
    try {
        // Prisma Client is already initialized as a singleton
        // No need to connect explicitly in Lambda

        // Perform database operations
        const result = await prisma.message.findMany({
            where: {
                isPrivate: false,
            },
            orderBy: {
                createdAt: 'desc',
            },
            take: 20,
        });

        return {
            statusCode: 200,
            body: JSON.stringify(result),
        };
    } catch (error) {
        console.error('Lambda handler error:', error);
        return {
            statusCode: 500,
            body: JSON.stringify({ error: 'Internal server error' }),
        };
    }
    // Note: Don't disconnect in Lambda - connection is reused across invocations
}

/**
 * Example 5: Express server pattern
 */
export async function startServer() {
    // Connect to database on server startup
    await connectDB();

    // Start Express server
    // ... server setup code ...

    // Handle graceful shutdown
    process.on('SIGTERM', async () => {
        console.log('SIGTERM received, closing database connection');
        await disconnectDB();
        process.exit(0);
    });
}

/**
 * Example 6: Transaction usage
 */
async function transactionExample() {
    try {
        const result = await prisma.$transaction(async (tx) => {
            // Create a user
            const user = await tx.user.create({
                data: {
                    username: 'testuser',
                    email: 'test@example.com',
                    passwordHash: 'hashed_password',
                },
            });

            // Create a message for that user
            const message = await tx.message.create({
                data: {
                    userId: user.userId,
                    content: 'Hello world!',
                    nickname: user.username,
                    isAnonymous: false,
                    isPrivate: false,
                },
            });

            return { user, message };
        });

        console.log('Transaction completed:', result);
    } catch (error) {
        console.error('Transaction failed:', error);
    }
}

// Export examples for documentation
export const examples = {
    basicUsage,
    explicitConnection,
    healthCheckExample,
    transactionExample,
};
