# Error Handling Middleware

## Overview

The error handling middleware provides a centralized, consistent way to handle all errors in the message board system. It automatically formats errors according to the API specification, logs them appropriately, and returns standardized error responses to clients.

## Features

- **Unified Error Format**: All errors follow the same response structure
- **Comprehensive Error Type Handling**: Handles validation, authentication, authorization, resource not found, rate limiting, and server errors
- **Automatic Error Logging**: Logs errors with appropriate severity levels
- **Prisma Integration**: Automatically handles Prisma database errors
- **JWT Integration**: Handles JWT token errors
- **Security**: Prevents sensitive information leakage in error responses

## Usage

### Basic Setup

Add the error middleware as the last middleware in your Express app:

```typescript
import express from 'express';
import { errorMiddleware, notFoundHandler } from './middleware';

const app = express();

// ... your routes here ...

// 404 handler (must be after all routes)
app.use(notFoundHandler);

// Error handler (must be last)
app.use(errorMiddleware);
```

### Throwing Errors

#### Using AppError

For application-specific errors, use the `AppError` class:

```typescript
import { AppError } from './middleware';
import { ErrorCode } from './types';

// 400 Bad Request
throw new AppError(
    400,
    ErrorCode.INVALID_INPUT,
    'Email format is invalid',
    { field: 'email' }
);

// 401 Unauthorized
throw new AppError(
    401,
    ErrorCode.MISSING_TOKEN,
    'Authorization token is required'
);

// 403 Forbidden
throw new AppError(
    403,
    ErrorCode.FORBIDDEN,
    'You do not have permission to access this resource'
);

// 404 Not Found
throw new AppError(
    404,
    ErrorCode.MESSAGE_NOT_FOUND,
    'Message not found'
);

// 429 Too Many Requests
throw new AppError(
    429,
    ErrorCode.RATE_LIMIT_EXCEEDED,
    'Too many requests. Please try again later.'
);

// 500 Internal Server Error
throw new AppError(
    500,
    ErrorCode.INTERNAL_ERROR,
    'An unexpected error occurred'
);
```

#### Automatic Error Handling

The middleware automatically handles:

1. **Prisma Errors**:
   - Validation errors → 400 Bad Request
   - Unique constraint violations (P2002) → 400 Bad Request
   - Foreign key violations (P2003) → 400 Bad Request
   - Record not found (P2025) → 404 Not Found
   - Other database errors → 500 Internal Server Error

2. **JWT Errors**:
   - JsonWebTokenError → 401 Unauthorized
   - TokenExpiredError → 401 Unauthorized

3. **Validation Errors**:
   - Custom validation errors → 400 Bad Request

4. **Unknown Errors**:
   - Any other error → 500 Internal Server Error

### Error Response Format

All errors follow this format:

```json
{
  "error": {
    "code": "ERROR_CODE",
    "message": "Human-readable error message",
    "details": {
      // Optional: additional error details
    }
  }
}
```

### HTTP Status Codes

| Status Code | Error Type | Example |
|-------------|------------|---------|
| 400 | Bad Request | Invalid input, validation errors |
| 401 | Unauthorized | Missing or invalid token |
| 403 | Forbidden | Insufficient permissions |
| 404 | Not Found | Resource not found |
| 429 | Too Many Requests | Rate limit exceeded |
| 500 | Internal Server Error | Unexpected server errors |

### Error Codes

Available error codes (from `ErrorCode` enum):

**Validation Errors (400)**:
- `INVALID_INPUT`: General input validation failure
- `MISSING_FIELD`: Required field is missing
- `INVALID_EMAIL`: Email format is invalid
- `PASSWORD_TOO_SHORT`: Password doesn't meet length requirements
- `CONTENT_TOO_LONG`: Content exceeds maximum length

**Authentication Errors (401)**:
- `MISSING_TOKEN`: Authorization token is missing
- `INVALID_TOKEN`: Token is invalid or malformed
- `TOKEN_EXPIRED`: Token has expired
- `INVALID_CREDENTIALS`: Login credentials are incorrect

**Authorization Errors (403)**:
- `FORBIDDEN`: Access to resource is forbidden
- `INSUFFICIENT_PERMISSIONS`: User lacks required permissions

**Resource Errors (404)**:
- `USER_NOT_FOUND`: User does not exist
- `MESSAGE_NOT_FOUND`: Message does not exist

**Rate Limiting (429)**:
- `RATE_LIMIT_EXCEEDED`: Too many requests in time window

**Server Errors (500)**:
- `INTERNAL_ERROR`: Unexpected internal error
- `DATABASE_ERROR`: Database operation failed

## Error Logging

The middleware automatically logs errors:

- **4xx errors**: Logged as warnings (without stack trace)
- **5xx errors**: Logged as errors (with full stack trace)

Log entries include:
- Timestamp
- HTTP method and path
- Status code
- Error code and message
- User ID (if authenticated)
- IP address

Example log output:

```
Client Error: {
  timestamp: '2024-01-15T10:30:00.000Z',
  method: 'POST',
  path: '/api/messages',
  statusCode: 400,
  errorCode: 'INVALID_INPUT',
  message: 'Content is required',
  userId: 'user-123',
  ip: '192.168.1.1'
}
```

## Examples

### In Route Handlers

```typescript
import { Request, Response, NextFunction } from 'express';
import { AppError } from './middleware';
import { ErrorCode } from './types';

// Async route handler
app.post('/api/messages', async (req: Request, res: Response, next: NextFunction) => {
    try {
        const { content, nickname } = req.body;

        // Validation
        if (!content) {
            throw new AppError(
                400,
                ErrorCode.MISSING_FIELD,
                'Content is required',
                { field: 'content' }
            );
        }

        if (content.length > 1000) {
            throw new AppError(
                400,
                ErrorCode.CONTENT_TOO_LONG,
                'Content must not exceed 1000 characters',
                { maxLength: 1000, actualLength: content.length }
            );
        }

        // Create message
        const message = await messageService.createMessage({ content, nickname });

        res.status(201).json(message);
    } catch (error) {
        // Pass error to error middleware
        next(error);
    }
});
```

### In Services

```typescript
export class MessageService {
    async getMessage(messageId: string, userId?: string): Promise<Message> {
        const message = await prisma.message.findUnique({
            where: { messageId }
        });

        if (!message) {
            throw new AppError(
                404,
                ErrorCode.MESSAGE_NOT_FOUND,
                'Message not found'
            );
        }

        // Check access permissions
        if (message.isPrivate && message.userId !== userId) {
            throw new AppError(
                403,
                ErrorCode.FORBIDDEN,
                'You do not have permission to view this message'
            );
        }

        return message;
    }
}
```

## Testing

The error middleware includes comprehensive tests covering:

- All HTTP status codes (400, 401, 403, 404, 429, 500)
- All error types (AppError, Prisma, JWT, validation, generic)
- Error response formatting
- Error logging
- 404 not found handler

Run tests:

```bash
npm test -- errorMiddleware.test.ts
```

## Requirements Coverage

This implementation satisfies the following requirements:

- **14.1**: Returns 400 Bad Request with detailed error messages for invalid requests
- **14.2**: Returns 401 Unauthorized when user is not authenticated
- **14.3**: Returns 403 Forbidden when user lacks permissions
- **14.4**: Returns 404 Not Found when resource doesn't exist
- **14.5**: Returns 429 Too Many Requests when rate limit is exceeded
- **14.6**: Returns 500 Internal Server Error and logs errors for server failures
- **14.7**: All error responses include error code and human-readable message

## Best Practices

1. **Always use AppError for application errors**: This ensures consistent error handling
2. **Include helpful error messages**: Make messages clear and actionable for clients
3. **Use appropriate error codes**: Choose the most specific error code available
4. **Add details when helpful**: Include additional context in the details field
5. **Let Prisma errors bubble up**: The middleware handles them automatically
6. **Don't expose sensitive information**: Never include passwords, tokens, or internal details in error messages
7. **Use next(error) in async handlers**: Always pass errors to the error middleware
