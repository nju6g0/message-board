import { Request, Response, NextFunction } from "express";
import { ErrorCode, ErrorResponse } from "../types";
import { Prisma } from "@prisma/client";
import { AuthError } from "../services/AuthService";

/**
 * Custom error class for application errors
 */
export class AppError extends Error {
  constructor(
    public statusCode: number,
    public code: ErrorCode,
    message: string,
    public details?: any,
  ) {
    super(message);
    this.name = "AppError";
    Error.captureStackTrace(this, this.constructor);
  }
}

/**
 * Format error response according to API specification
 * @param err - Error object
 * @returns Formatted error response
 */
export const formatErrorResponse = (err: any): ErrorResponse => {
  // Handle AppError (custom application errors)
  if (err instanceof AppError) {
    return {
      error: {
        code: err.code,
        message: err.message,
        details: err.details,
      },
    };
  }

  // Handle AuthError (authentication errors)
  if (err instanceof AuthError) {
    return {
      error: {
        code: err.code as ErrorCode,
        message: err.message,
      },
    };
  }

  // Handle Prisma validation errors
  if (err instanceof Prisma.PrismaClientValidationError) {
    return {
      error: {
        code: ErrorCode.INVALID_INPUT,
        message: "Invalid input data",
        details: err.message,
      },
    };
  }

  // Handle Prisma known request errors (e.g., unique constraint violations)
  if (err instanceof Prisma.PrismaClientKnownRequestError) {
    // Unique constraint violation
    if (err.code === "P2002") {
      return {
        error: {
          code: ErrorCode.INVALID_INPUT,
          message: "A record with this value already exists",
          details: {
            field: err.meta?.target,
          },
        },
      };
    }

    // Foreign key constraint violation
    if (err.code === "P2003") {
      return {
        error: {
          code: ErrorCode.INVALID_INPUT,
          message: "Referenced record does not exist",
          details: {
            field: err.meta?.field_name,
          },
        },
      };
    }

    // Record not found
    if (err.code === "P2025") {
      return {
        error: {
          code: ErrorCode.MESSAGE_NOT_FOUND,
          message: "Record not found",
        },
      };
    }

    // Generic Prisma error
    return {
      error: {
        code: ErrorCode.DATABASE_ERROR,
        message: "Database operation failed",
        details: err.code,
      },
    };
  }

  // Handle JWT errors
  if (err.name === "JsonWebTokenError") {
    return {
      error: {
        code: ErrorCode.INVALID_TOKEN,
        message: "Invalid or malformed token",
      },
    };
  }

  if (err.name === "TokenExpiredError") {
    return {
      error: {
        code: ErrorCode.TOKEN_EXPIRED,
        message: "Token has expired",
      },
    };
  }

  // Handle validation errors (from custom validators)
  if (err.name === "ValidationError") {
    return {
      error: {
        code: ErrorCode.INVALID_INPUT,
        message: err.message,
        details: err.details,
      },
    };
  }

  // Default internal server error
  return {
    error: {
      code: ErrorCode.INTERNAL_ERROR,
      message: "An unexpected error occurred",
    },
  };
};

/**
 * Get HTTP status code from error
 * @param err - Error object
 * @returns HTTP status code
 */
const getStatusCode = (err: any): number => {
  // AppError has explicit status code
  if (err instanceof AppError) {
    return err.statusCode;
  }

  // AuthError -> 401 (Unauthorized) or 400 (Bad Request)
  if (err instanceof AuthError) {
    return 401;
  }

  // Prisma validation errors -> 400
  if (err instanceof Prisma.PrismaClientValidationError) {
    return 400;
  }

  // Prisma known request errors
  if (err instanceof Prisma.PrismaClientKnownRequestError) {
    // Unique constraint, foreign key -> 400
    if (err.code === "P2002" || err.code === "P2003") {
      return 400;
    }
    // Record not found -> 404
    if (err.code === "P2025") {
      return 404;
    }
    // Other database errors -> 500
    return 500;
  }

  // JWT errors -> 401
  if (err.name === "JsonWebTokenError" || err.name === "TokenExpiredError") {
    return 401;
  }

  // Validation errors -> 400
  if (err.name === "ValidationError") {
    return 400;
  }

  // Default to 500
  return 500;
};

/**
 * Determine if error should be logged
 * @param statusCode - HTTP status code
 * @returns true if error should be logged
 */
const shouldLogError = (statusCode: number): boolean => {
  // Log all 5xx errors (server errors)
  // Log 4xx errors as warnings (client errors)
  return statusCode >= 400;
};

/**
 * Log error with appropriate level
 * @param err - Error object
 * @param statusCode - HTTP status code
 * @param req - Express request object
 */
const logError = (err: any, statusCode: number, req: Request): void => {
  const logData = {
    timestamp: new Date().toISOString(),
    method: req.method,
    path: req.path,
    statusCode,
    errorCode: err.code || err.name,
    message: err.message,
    userId: req.user?.userId,
    ip: req.headers["x-forwarded-for"] || req.socket.remoteAddress,
  };

  if (statusCode >= 500) {
    // Log 5xx errors with full stack trace
    console.error("Server Error:", {
      ...logData,
      stack: err.stack,
    });
  } else if (statusCode >= 400) {
    // Log 4xx errors as warnings (without stack trace)
    console.warn("Client Error:", logData);
  }
};

/**
 * Error handling middleware
 * Catches all errors thrown in the application and formats them consistently
 * Logs errors appropriately based on severity
 * Returns standardized error responses to clients
 *
 * Requirements: 14.1, 14.2, 14.3, 14.4, 14.5, 14.6, 14.7
 */
export const errorMiddleware = (
  err: any,
  req: Request,
  res: Response,
  _next: NextFunction,
): void => {
  // Get status code
  const statusCode = getStatusCode(err);

  // Format error response
  const errorResponse = formatErrorResponse(err);

  // Log error if needed
  if (shouldLogError(statusCode)) {
    logError(err, statusCode, req);
  }

  // Send error response
  res.status(statusCode).json(errorResponse);
};

/**
 * 404 Not Found handler
 * Should be placed after all route handlers
 */
export const notFoundHandler = (
  req: Request,
  _res: Response,
  next: NextFunction,
): void => {
  const error = new AppError(
    404,
    ErrorCode.MESSAGE_NOT_FOUND,
    `Route ${req.method} ${req.path} not found`,
  );
  next(error);
};
