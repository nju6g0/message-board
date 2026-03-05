import { PrismaClient } from '@prisma/client';
import { prisma, connectDB, disconnectDB, checkDBHealth } from './db';

// Mock PrismaClient
jest.mock('@prisma/client', () => {
    const mockPrismaClient = {
        $connect: jest.fn(),
        $disconnect: jest.fn(),
        $queryRaw: jest.fn(),
    };

    return {
        PrismaClient: jest.fn(() => mockPrismaClient),
    };
});

describe('Database Connection Utility', () => {
    let mockPrisma: any;

    beforeEach(() => {
        // Get the mocked instance
        mockPrisma = new PrismaClient();
        jest.clearAllMocks();
    });

    describe('Singleton Pattern', () => {
        it('should export a Prisma Client instance', () => {
            expect(prisma).toBeDefined();
            // In test environment with mocks, we just verify it's defined
            expect(typeof prisma).toBe('object');
        });

        it('should reuse the same instance in non-production environments', () => {
            const originalEnv = process.env.NODE_ENV;
            process.env.NODE_ENV = 'development';

            // In development, global.prisma should be set
            expect(global.prisma).toBeDefined();

            process.env.NODE_ENV = originalEnv;
        });
    });

    describe('connectDB', () => {
        it('should connect successfully on first attempt', async () => {
            mockPrisma.$connect.mockResolvedValueOnce(undefined);

            await connectDB();

            expect(mockPrisma.$connect).toHaveBeenCalledTimes(1);
        });

        it('should retry on connection failure and eventually succeed', async () => {
            mockPrisma.$connect
                .mockRejectedValueOnce(new Error('Connection failed'))
                .mockRejectedValueOnce(new Error('Connection failed'))
                .mockResolvedValueOnce(undefined);

            await connectDB(3, 10); // 3 retries, 10ms delay

            expect(mockPrisma.$connect).toHaveBeenCalledTimes(3);
        });

        it('should throw error after max retries exceeded', async () => {
            mockPrisma.$connect.mockRejectedValue(new Error('Connection failed'));

            await expect(connectDB(2, 10)).rejects.toThrow(
                'Failed to connect to database after 2 attempts'
            );

            expect(mockPrisma.$connect).toHaveBeenCalledTimes(2);
        });

        it('should use default retry parameters', async () => {
            mockPrisma.$connect.mockResolvedValueOnce(undefined);

            await connectDB();

            expect(mockPrisma.$connect).toHaveBeenCalledTimes(1);
        });
    });

    describe('disconnectDB', () => {
        it('should disconnect from database', async () => {
            mockPrisma.$disconnect.mockResolvedValueOnce(undefined);

            await disconnectDB();

            expect(mockPrisma.$disconnect).toHaveBeenCalledTimes(1);
        });

        it('should handle disconnect errors gracefully', async () => {
            mockPrisma.$disconnect.mockRejectedValueOnce(new Error('Disconnect failed'));

            await expect(disconnectDB()).rejects.toThrow('Disconnect failed');
        });
    });

    describe('checkDBHealth', () => {
        it('should return true when database is healthy', async () => {
            mockPrisma.$queryRaw.mockResolvedValueOnce([{ '?column?': 1 }]);

            const isHealthy = await checkDBHealth();

            expect(isHealthy).toBe(true);
            expect(mockPrisma.$queryRaw).toHaveBeenCalled();
        });

        it('should return false when database health check fails', async () => {
            mockPrisma.$queryRaw.mockRejectedValueOnce(new Error('Query failed'));

            const isHealthy = await checkDBHealth();

            expect(isHealthy).toBe(false);
        });

        it('should log error when health check fails', async () => {
            const consoleErrorSpy = jest.spyOn(console, 'error').mockImplementation();
            mockPrisma.$queryRaw.mockRejectedValueOnce(new Error('Query failed'));

            await checkDBHealth();

            expect(consoleErrorSpy).toHaveBeenCalledWith(
                'Database health check failed:',
                expect.any(Error)
            );

            consoleErrorSpy.mockRestore();
        });
    });

    describe('Connection Pool Management', () => {
        it('should handle multiple concurrent connection attempts', async () => {
            mockPrisma.$connect.mockResolvedValue(undefined);

            const connections = await Promise.all([
                connectDB(),
                connectDB(),
                connectDB(),
            ]);

            expect(connections).toHaveLength(3);
            // Should attempt to connect multiple times (one per call)
            expect(mockPrisma.$connect).toHaveBeenCalled();
        });
    });

    describe('Error Handling', () => {
        it('should handle network timeout errors', async () => {
            const timeoutError = new Error('Connection timeout');
            mockPrisma.$connect.mockRejectedValue(timeoutError);

            await expect(connectDB(1, 10)).rejects.toThrow(
                'Failed to connect to database after 1 attempts'
            );
        });

        it('should handle authentication errors', async () => {
            const authError = new Error('Authentication failed');
            mockPrisma.$connect.mockRejectedValue(authError);

            await expect(connectDB(1, 10)).rejects.toThrow(
                'Failed to connect to database after 1 attempts'
            );
        });
    });
});
