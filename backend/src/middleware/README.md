# Authentication Middleware

This directory contains authentication middleware for the message board system.

## Available Middleware

### `verifyToken`

Requires a valid JWT token in the Authorization header. Returns 401 if token is missing or invalid.

**Use case:** Protected endpoints that require authentication (e.g., bookmarks, related messages)

**Example:**
```typescript
import { verifyToken } from './middleware';

app.get('/api/bookmarks', verifyToken, async (req, res) => {
    // req.user is guaranteed to be defined here
    const userId = req.user.userId;
    // ... fetch bookmarks for user
});
```

### `optionalAuth`

Allows requests without token to proceed. If token is provided and valid, attaches user info to request. If token is provided but invalid, returns 401.

**Use case:** Endpoints that work for both anonymous and authenticated users (e.g., message list, create message)

**Example:**
```typescript
import { optionalAuth } from './middleware';

app.get('/api/messages', optionalAuth, async (req, res) => {
    // req.user may or may not be defined
    const userId = req.user?.userId;
    
    if (userId) {
        // Return public messages + user's private messages
    } else {
        // Return only public messages
    }
});
```

## Request Object Extension

Both middleware functions extend the Express Request object with a `user` property:

```typescript
interface Request {
    user?: {
        userId: string;
        username: string;
    };
}
```

## Error Responses

Both middleware functions return standardized error responses:

**Missing Token (verifyToken only):**
```json
{
    "error": {
        "code": "MISSING_TOKEN",
        "message": "Authorization token is required"
    }
}
```

**Invalid Token:**
```json
{
    "error": {
        "code": "INVALID_TOKEN",
        "message": "Invalid or malformed token"
    }
}
```

**Expired Token:**
```json
{
    "error": {
        "code": "TOKEN_EXPIRED",
        "message": "Token has expired"
    }
}
```

## Testing

Comprehensive tests are available in `authMiddleware.test.ts`. Run tests with:

```bash
npm test -- authMiddleware.test.ts
```

## Implementation Details

- Tokens must be provided in the `Authorization` header with the format: `Bearer <token>`
- Token verification is handled by the `AuthService`
- Both middleware functions are async and properly handle errors
- The middleware is stateless and safe for concurrent requests
