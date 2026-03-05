import bcrypt from 'bcrypt';
import jwt from 'jsonwebtoken';
import { PrismaClient } from '@prisma/client';

const prisma = new PrismaClient();

// JWT configuration
const JWT_SECRET = process.env.JWT_SECRET || 'your-secret-key-change-in-production';
const JWT_EXPIRES_IN = process.env.JWT_EXPIRES_IN || '7d';

// Validation constants
const USERNAME_MIN_LENGTH = 3;
const USERNAME_MAX_LENGTH = 20;
const PASSWORD_MIN_LENGTH = 8;
const PASSWORD_MAX_LENGTH = 50;
const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

// Error codes
export enum AuthErrorCode {
    INVALID_INPUT = 'INVALID_INPUT',
    INVALID_EMAIL = 'INVALID_EMAIL',
    PASSWORD_TOO_SHORT = 'PASSWORD_TOO_SHORT',
    USERNAME_TOO_SHORT = 'USERNAME_TOO_SHORT',
    USERNAME_TOO_LONG = 'USERNAME_TOO_LONG',
    INVALID_CREDENTIALS = 'INVALID_CREDENTIALS',
    USER_ALREADY_EXISTS = 'USER_ALREADY_EXISTS',
    INVALID_TOKEN = 'INVALID_TOKEN',
    TOKEN_EXPIRED = 'TOKEN_EXPIRED',
}

export class AuthError extends Error {
    constructor(public code: AuthErrorCode, message: string) {
        super(message);
        this.name = 'AuthError';
    }
}

export interface TokenPayload {
    userId: string;
    iat?: number;
    exp?: number;
}

export interface User {
    userId: string;
    username: string;
    email: string;
    createdAt: Date;
}

export interface RegisterResult {
    user: User;
    token: string;
}

export interface LoginResult {
    user: User;
    token: string;
}

export class AuthService {
    /**
     * Hash a password using bcrypt
     * @param password - Plain text password
     * @returns Hashed password
     */
    async hashPassword(password: string): Promise<string> {
        const saltRounds = 10;
        return bcrypt.hash(password, saltRounds);
    }

    /**
     * Verify a password against a hash
     * @param password - Plain text password
     * @param hash - Hashed password
     * @returns True if password matches, false otherwise
     */
    async verifyPassword(password: string, hash: string): Promise<boolean> {
        return bcrypt.compare(password, hash);
    }

    /**
     * Generate a JWT token for a user
     * @param userId - User ID
     * @returns JWT token
     */
    generateToken(userId: string): string {
        return jwt.sign({ userId }, JWT_SECRET, { expiresIn: JWT_EXPIRES_IN } as jwt.SignOptions);
    }

    /**
     * Verify and decode a JWT token
     * @param token - JWT token
     * @returns Decoded token payload
     * @throws AuthError if token is invalid or expired
     */
    async verifyToken(token: string): Promise<TokenPayload> {
        try {
            const decoded = jwt.verify(token, JWT_SECRET) as TokenPayload;
            return decoded;
        } catch (error: any) {
            if (error.name === 'TokenExpiredError') {
                throw new AuthError(AuthErrorCode.TOKEN_EXPIRED, 'Token has expired');
            }
            throw new AuthError(AuthErrorCode.INVALID_TOKEN, 'Invalid token');
        }
    }

    /**
     * Validate registration input
     * @param username - Username
     * @param email - Email address
     * @param password - Password
     * @throws AuthError if validation fails
     */
    private validateRegistrationInput(username: string, email: string, password: string): void {
        // Validate username
        if (!username || username.length < USERNAME_MIN_LENGTH) {
            throw new AuthError(
                AuthErrorCode.USERNAME_TOO_SHORT,
                `Username must be at least ${USERNAME_MIN_LENGTH} characters`
            );
        }
        if (username.length > USERNAME_MAX_LENGTH) {
            throw new AuthError(
                AuthErrorCode.USERNAME_TOO_LONG,
                `Username must be at most ${USERNAME_MAX_LENGTH} characters`
            );
        }

        // Validate email
        if (!email || !EMAIL_REGEX.test(email)) {
            throw new AuthError(AuthErrorCode.INVALID_EMAIL, 'Invalid email format');
        }

        // Validate password
        if (!password || password.length < PASSWORD_MIN_LENGTH) {
            throw new AuthError(
                AuthErrorCode.PASSWORD_TOO_SHORT,
                `Password must be at least ${PASSWORD_MIN_LENGTH} characters`
            );
        }
        if (password.length > PASSWORD_MAX_LENGTH) {
            throw new AuthError(
                AuthErrorCode.INVALID_INPUT,
                `Password must be at most ${PASSWORD_MAX_LENGTH} characters`
            );
        }
    }

    /**
     * Register a new user
     * @param username - Username
     * @param email - Email address
     * @param password - Plain text password
     * @returns User object and JWT token
     * @throws AuthError if validation fails or user already exists
     */
    async register(username: string, email: string, password: string): Promise<RegisterResult> {
        // Validate input
        this.validateRegistrationInput(username, email, password);

        // Check if user already exists
        const existingUser = await prisma.user.findFirst({
            where: {
                OR: [{ email }, { username }],
            },
        });

        if (existingUser) {
            throw new AuthError(
                AuthErrorCode.USER_ALREADY_EXISTS,
                'User with this email or username already exists'
            );
        }

        // Hash password
        const passwordHash = await this.hashPassword(password);

        // Create user
        const user = await prisma.user.create({
            data: {
                username,
                email,
                passwordHash,
            },
        });

        // Generate token
        const token = this.generateToken(user.userId);

        return {
            user: {
                userId: user.userId,
                username: user.username,
                email: user.email,
                createdAt: user.createdAt,
            },
            token,
        };
    }

    /**
     * Login a user
     * @param email - Email address
     * @param password - Plain text password
     * @returns User object and JWT token
     * @throws AuthError if credentials are invalid
     */
    async login(email: string, password: string): Promise<LoginResult> {
        // Validate input
        if (!email || !password) {
            throw new AuthError(AuthErrorCode.INVALID_INPUT, 'Email and password are required');
        }

        // Find user by email
        const user = await prisma.user.findUnique({
            where: { email },
        });

        if (!user) {
            throw new AuthError(AuthErrorCode.INVALID_CREDENTIALS, 'Invalid email or password');
        }

        // Verify password
        const isPasswordValid = await this.verifyPassword(password, user.passwordHash);

        if (!isPasswordValid) {
            throw new AuthError(AuthErrorCode.INVALID_CREDENTIALS, 'Invalid email or password');
        }

        // Generate token
        const token = this.generateToken(user.userId);

        return {
            user: {
                userId: user.userId,
                username: user.username,
                email: user.email,
                createdAt: user.createdAt,
            },
            token,
        };
    }
}

// Export singleton instance
export const authService = new AuthService();
