import { AuthService, AuthError, AuthErrorCode } from './AuthService';
import { PrismaClient } from '@prisma/client';
import bcrypt from 'bcrypt';
import jwt from 'jsonwebtoken';

// Mock Prisma Client
jest.mock('@prisma/client', () => {
    const mockPrismaClient = {
        user: {
            findFirst: jest.fn(),
            findUnique: jest.fn(),
            create: jest.fn(),
        },
    };
    return {
        PrismaClient: jest.fn(() => mockPrismaClient),
    };
});

// Mock bcrypt
jest.mock('bcrypt');

// Mock jsonwebtoken
jest.mock('jsonwebtoken');

describe('AuthService', () => {
    let authService: AuthService;
    let mockPrisma: any;

    beforeEach(() => {
        authService = new AuthService();
        mockPrisma = new PrismaClient();
        jest.clearAllMocks();
    });

    describe('hashPassword', () => {
        it('should hash a password using bcrypt', async () => {
            const password = 'testPassword123';
            const hashedPassword = 'hashedPassword';

            (bcrypt.hash as jest.Mock).mockResolvedValue(hashedPassword);

            const result = await authService.hashPassword(password);

            expect(bcrypt.hash).toHaveBeenCalledWith(password, 10);
            expect(result).toBe(hashedPassword);
        });
    });

    describe('verifyPassword', () => {
        it('should return true for matching password', async () => {
            const password = 'testPassword123';
            const hash = 'hashedPassword';

            (bcrypt.compare as jest.Mock).mockResolvedValue(true);

            const result = await authService.verifyPassword(password, hash);

            expect(bcrypt.compare).toHaveBeenCalledWith(password, hash);
            expect(result).toBe(true);
        });

        it('should return false for non-matching password', async () => {
            const password = 'wrongPassword';
            const hash = 'hashedPassword';

            (bcrypt.compare as jest.Mock).mockResolvedValue(false);

            const result = await authService.verifyPassword(password, hash);

            expect(bcrypt.compare).toHaveBeenCalledWith(password, hash);
            expect(result).toBe(false);
        });
    });

    describe('generateToken', () => {
        it('should generate a JWT token', () => {
            const userId = 'user-123';
            const token = 'jwt-token';

            (jwt.sign as jest.Mock).mockReturnValue(token);

            const result = authService.generateToken(userId);

            expect(jwt.sign).toHaveBeenCalledWith(
                { userId },
                expect.any(String),
                { expiresIn: expect.any(String) }
            );
            expect(result).toBe(token);
        });
    });

    describe('verifyToken', () => {
        it('should verify and decode a valid token', async () => {
            const token = 'valid-token';
            const payload = { userId: 'user-123', iat: 1234567890, exp: 1234567890 };

            (jwt.verify as jest.Mock).mockReturnValue(payload);

            const result = await authService.verifyToken(token);

            expect(jwt.verify).toHaveBeenCalledWith(token, expect.any(String));
            expect(result).toEqual(payload);
        });

        it('should throw AuthError for expired token', async () => {
            const token = 'expired-token';

            (jwt.verify as jest.Mock).mockImplementation(() => {
                const error = new Error('jwt expired');
                error.name = 'TokenExpiredError';
                throw error;
            });

            await expect(authService.verifyToken(token)).rejects.toThrow(AuthError);
            await expect(authService.verifyToken(token)).rejects.toMatchObject({
                code: AuthErrorCode.TOKEN_EXPIRED,
            });
        });

        it('should throw AuthError for invalid token', async () => {
            const token = 'invalid-token';

            (jwt.verify as jest.Mock).mockImplementation(() => {
                throw new Error('invalid token');
            });

            await expect(authService.verifyToken(token)).rejects.toThrow(AuthError);
            await expect(authService.verifyToken(token)).rejects.toMatchObject({
                code: AuthErrorCode.INVALID_TOKEN,
            });
        });
    });

    describe('register', () => {
        it('should register a new user successfully', async () => {
            const username = 'testuser';
            const email = 'test@example.com';
            const password = 'password123';
            const hashedPassword = 'hashedPassword';
            const token = 'jwt-token';

            const mockUser = {
                userId: 'user-123',
                username,
                email,
                passwordHash: hashedPassword,
                createdAt: new Date(),
                updatedAt: new Date(),
            };

            mockPrisma.user.findFirst.mockResolvedValue(null);
            (bcrypt.hash as jest.Mock).mockResolvedValue(hashedPassword);
            mockPrisma.user.create.mockResolvedValue(mockUser);
            (jwt.sign as jest.Mock).mockReturnValue(token);

            const result = await authService.register(username, email, password);

            expect(mockPrisma.user.findFirst).toHaveBeenCalledWith({
                where: {
                    OR: [{ email }, { username }],
                },
            });
            expect(bcrypt.hash).toHaveBeenCalledWith(password, 10);
            expect(mockPrisma.user.create).toHaveBeenCalledWith({
                data: {
                    username,
                    email,
                    passwordHash: hashedPassword,
                },
            });
            expect(result).toEqual({
                user: {
                    userId: mockUser.userId,
                    username: mockUser.username,
                    email: mockUser.email,
                    createdAt: mockUser.createdAt,
                },
                token,
            });
        });

        it('should throw error for username too short', async () => {
            const username = 'ab';
            const email = 'test@example.com';
            const password = 'password123';

            await expect(authService.register(username, email, password)).rejects.toThrow(AuthError);
            await expect(authService.register(username, email, password)).rejects.toMatchObject({
                code: AuthErrorCode.USERNAME_TOO_SHORT,
            });
        });

        it('should throw error for username too long', async () => {
            const username = 'a'.repeat(21);
            const email = 'test@example.com';
            const password = 'password123';

            await expect(authService.register(username, email, password)).rejects.toThrow(AuthError);
            await expect(authService.register(username, email, password)).rejects.toMatchObject({
                code: AuthErrorCode.USERNAME_TOO_LONG,
            });
        });

        it('should throw error for invalid email', async () => {
            const username = 'testuser';
            const email = 'invalid-email';
            const password = 'password123';

            await expect(authService.register(username, email, password)).rejects.toThrow(AuthError);
            await expect(authService.register(username, email, password)).rejects.toMatchObject({
                code: AuthErrorCode.INVALID_EMAIL,
            });
        });

        it('should throw error for password too short', async () => {
            const username = 'testuser';
            const email = 'test@example.com';
            const password = 'short';

            await expect(authService.register(username, email, password)).rejects.toThrow(AuthError);
            await expect(authService.register(username, email, password)).rejects.toMatchObject({
                code: AuthErrorCode.PASSWORD_TOO_SHORT,
            });
        });

        it('should throw error for existing user', async () => {
            const username = 'testuser';
            const email = 'test@example.com';
            const password = 'password123';

            const existingUser = {
                userId: 'existing-user',
                username,
                email,
                passwordHash: 'hash',
                createdAt: new Date(),
                updatedAt: new Date(),
            };

            mockPrisma.user.findFirst.mockResolvedValue(existingUser);

            await expect(authService.register(username, email, password)).rejects.toThrow(AuthError);
            await expect(authService.register(username, email, password)).rejects.toMatchObject({
                code: AuthErrorCode.USER_ALREADY_EXISTS,
            });
        });
    });

    describe('login', () => {
        it('should login successfully with valid credentials', async () => {
            const email = 'test@example.com';
            const password = 'password123';
            const hashedPassword = 'hashedPassword';
            const token = 'jwt-token';

            const mockUser = {
                userId: 'user-123',
                username: 'testuser',
                email,
                passwordHash: hashedPassword,
                createdAt: new Date(),
                updatedAt: new Date(),
            };

            mockPrisma.user.findUnique.mockResolvedValue(mockUser);
            (bcrypt.compare as jest.Mock).mockResolvedValue(true);
            (jwt.sign as jest.Mock).mockReturnValue(token);

            const result = await authService.login(email, password);

            expect(mockPrisma.user.findUnique).toHaveBeenCalledWith({
                where: { email },
            });
            expect(bcrypt.compare).toHaveBeenCalledWith(password, hashedPassword);
            expect(result).toEqual({
                user: {
                    userId: mockUser.userId,
                    username: mockUser.username,
                    email: mockUser.email,
                    createdAt: mockUser.createdAt,
                },
                token,
            });
        });

        it('should throw error for non-existent user', async () => {
            const email = 'nonexistent@example.com';
            const password = 'password123';

            mockPrisma.user.findUnique.mockResolvedValue(null);

            await expect(authService.login(email, password)).rejects.toThrow(AuthError);
            await expect(authService.login(email, password)).rejects.toMatchObject({
                code: AuthErrorCode.INVALID_CREDENTIALS,
            });
        });

        it('should throw error for incorrect password', async () => {
            const email = 'test@example.com';
            const password = 'wrongpassword';
            const hashedPassword = 'hashedPassword';

            const mockUser = {
                userId: 'user-123',
                username: 'testuser',
                email,
                passwordHash: hashedPassword,
                createdAt: new Date(),
                updatedAt: new Date(),
            };

            mockPrisma.user.findUnique.mockResolvedValue(mockUser);
            (bcrypt.compare as jest.Mock).mockResolvedValue(false);

            await expect(authService.login(email, password)).rejects.toThrow(AuthError);
            await expect(authService.login(email, password)).rejects.toMatchObject({
                code: AuthErrorCode.INVALID_CREDENTIALS,
            });
        });

        it('should throw error for missing email', async () => {
            const email = '';
            const password = 'password123';

            await expect(authService.login(email, password)).rejects.toThrow(AuthError);
            await expect(authService.login(email, password)).rejects.toMatchObject({
                code: AuthErrorCode.INVALID_INPUT,
            });
        });

        it('should throw error for missing password', async () => {
            const email = 'test@example.com';
            const password = '';

            await expect(authService.login(email, password)).rejects.toThrow(AuthError);
            await expect(authService.login(email, password)).rejects.toMatchObject({
                code: AuthErrorCode.INVALID_INPUT,
            });
        });
    });
});
