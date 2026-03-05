import { PrismaClient, Prisma } from '@prisma/client';

/**
 * Prisma Client singleton instance
 * Prevents multiple instances in development with hot-reloading
 */
declare global {
    // eslint-disable-next-line no-var
    var prisma: PrismaClient | undefined;
}

/**
 * Database connection configuration
 */
const prismaClientOptions: Prisma.PrismaClientOptions = {
    log: process.env.NODE_ENV === 'development'
        ? ['query', 'error', 'warn']
        : ['error'],
    errorFormat: 'minimal',
};

/**
 * Get or create Prisma Client instance
 * Uses singleton pattern to reuse connection across Lambda invocations
 */
export const prisma = global.prisma || new PrismaClient(prismaClientOptions);

if (process.env.NODE_ENV !== 'production') {
    global.prisma = prisma;
}

/**
 * Gracefully disconnect from database
 * Should be called when shutting down the application
 */
export async function disconnectDB(): Promise<void> {
    await prisma.$disconnect();
}

/**
 * Connect to database with retry logic
 * Useful for handling temporary connection issues
 */
export async function connectDB(maxRetries = 3, retryDelay = 1000): Promise<void> {
    let retries = 0;

    while (retries < maxRetries) {
        try {
            await prisma.$connect();
            console.log('Database connected successfully');
            return;
        } catch (error) {
            retries++;
            console.error(`Database connection attempt ${retries} failed:`, error);

            if (retries >= maxRetries) {
                throw new Error(`Failed to connect to database after ${maxRetries} attempts`);
            }

            // Wait before retrying
            await new Promise(resolve => setTimeout(resolve, retryDelay));
        }
    }
}

/**
 * Check database connection health
 * Returns true if connection is healthy, false otherwise
 */
export async function checkDBHealth(): Promise<boolean> {
    try {
        await prisma.$queryRaw`SELECT 1`;
        return true;
    } catch (error) {
        console.error('Database health check failed:', error);
        return false;
    }
}

export default prisma;
