# API 使用指南

## 概述

本文件提供留言板系統 API 的完整使用說明，包含所有端點的詳細資訊、請求/回應格式、錯誤處理和使用範例。

## 基本資訊

- **Base URL (本地開發)**: `http://localhost:3000`
- **Base URL (生產環境)**: `https://api.your-domain.com`
- **API 版本**: v1
- **內容類型**: `application/json`
- **字元編碼**: UTF-8

## 身份驗證

### JWT Token

大部分需要身份驗證的端點使用 JWT (JSON Web Token) 進行驗證。

**取得 Token**：

1. 透過 `/api/auth/register` 註冊新使用者
2. 或透過 `/api/auth/login` 登入現有使用者
3. 回應會包含 `token` 欄位

**使用 Token**：
在請求標頭中加入：

```
Authorization: Bearer <your_jwt_token>
```

**Token 有效期**：預設 7 天（可在伺服器設定中調整）

---

## API 端點

### 1. 身份驗證相關

#### 1.1 註冊新使用者

建立新的使用者帳號。

**端點**: `POST /api/auth/register`

**需要驗證**: 否

**請求標頭**:

```
Content-Type: application/json
```

**請求主體**:

```json
{
  "username": "string (3-20字元)",
  "email": "string (有效email格式)",
  "password": "string (8-50字元)"
}
```

**欄位說明**:

- `username`: 使用者名稱，3-20字元，必須唯一
- `email`: 電子郵件地址，必須是有效格式，必須唯一
- `password`: 密碼，8-50字元

**成功回應**: `201 Created`

```json
{
  "userId": "uuid",
  "username": "testuser",
  "token": "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9..."
}
```

**錯誤回應**:

`400 Bad Request` - 輸入驗證失敗

```json
{
  "error": {
    "code": "INVALID_INPUT",
    "message": "Username must be between 3 and 20 characters"
  }
}
```

`409 Conflict` - 使用者名稱或 email 已存在

```json
{
  "error": {
    "code": "USER_EXISTS",
    "message": "Username or email already exists"
  }
}
```

**範例**:

```bash
curl -X POST http://localhost:3000/api/auth/register \
  -H "Content-Type: application/json" \
  -d '{
    "username": "testuser",
    "email": "test@example.com",
    "password": "password123"
  }'
```

---

#### 1.2 使用者登入

使用 email 和密碼登入，取得 JWT token。

**端點**: `POST /api/auth/login`

**需要驗證**: 否

**請求標頭**:

```
Content-Type: application/json
```

**請求主體**:

```json
{
  "email": "string",
  "password": "string"
}
```

**成功回應**: `200 OK`

```json
{
  "userId": "uuid",
  "username": "testuser",
  "token": "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9..."
}
```

**錯誤回應**:

`400 Bad Request` - 缺少必要欄位

```json
{
  "error": {
    "code": "MISSING_FIELD",
    "message": "Email and password are required"
  }
}
```

`401 Unauthorized` - 登入憑證錯誤

```json
{
  "error": {
    "code": "INVALID_CREDENTIALS",
    "message": "Invalid email or password"
  }
}
```

**範例**:

```bash
curl -X POST http://localhost:3000/api/auth/login \
  -H "Content-Type: application/json" \
  -d '{
    "email": "test@example.com",
    "password": "password123"
  }'
```

---

### 2. 留言相關

#### 2.1 建立留言

建立新的留言或回覆。支援匿名和已登入使用者。

**端點**: `POST /api/messages`

**需要驗證**: 選填（匿名留言不需要，實名/私人留言需要）

**請求標頭**:

```
Content-Type: application/json
Authorization: Bearer <token> (選填)
```

**請求主體**:

```json
{
  "content": "string (1-1000字元)",
  "nickname": "string (1-50字元)",
  "isAnonymous": "boolean (預設false，需登入)",
  "isPrivate": "boolean (預設false，需登入)",
  "parentId": "uuid (選填，回覆時使用)",
  "taggedUserId": "uuid (選填，標記使用者)"
}
```

**欄位說明**:

- `content`: 留言內容，1-1000字元
- `nickname`: 顯示的暱稱
  - 匿名留言：使用者自訂暱稱
  - 實名留言：通常使用 username
- `isAnonymous`: 是否為匿名留言（需登入才能設定）
  - `true`: 匿名模式，不顯示 userId
  - `false`: 實名模式，顯示 userId
- `isPrivate`: 是否為私人留言（需登入才能設定）
  - `true`: 只有建立者可見
  - `false`: 所有人可見
- `parentId`: 父留言 ID（回覆時使用）
- `taggedUserId`: 標記的使用者 ID（回覆時可選）

**留言模式說明**:

1. **匿名留言**（不需登入）:
   - 不提供 Authorization header
   - `isAnonymous` 和 `isPrivate` 會被忽略
   - 留言自動設為公開

2. **實名留言**（需登入）:
   - 提供 Authorization header
   - 設定 `isAnonymous: false`
   - 留言會顯示 userId

3. **匿名留言（已登入）**（需登入）:
   - 提供 Authorization header
   - 設定 `isAnonymous: true`
   - 留言不顯示 userId，但系統會記錄建立者

4. **私人留言**（需登入）:
   - 提供 Authorization header
   - 設定 `isPrivate: true`
   - 只有建立者可見

**成功回應**: `201 Created`

```json
{
  "messageId": "uuid",
  "content": "這是一則留言",
  "nickname": "testuser",
  "createdAt": "2024-01-15T10:30:00.000Z",
  "isPrivate": false,
  "isAnonymous": false,
  "userId": "uuid (若為實名)",
  "parentId": null
}
```

**錯誤回應**:

`400 Bad Request` - 缺少必要欄位或格式錯誤

```json
{
  "error": {
    "code": "MISSING_FIELD",
    "message": "Content and nickname are required"
  }
}
```

`401 Unauthorized` - 嘗試建立私人/匿名（已登入）留言但未提供 token

```json
{
  "error": {
    "code": "MISSING_TOKEN",
    "message": "Authentication required"
  }
}
```

`429 Too Many Requests` - 超過速率限制（1分鐘5則）

```json
{
  "error": {
    "code": "RATE_LIMIT_EXCEEDED",
    "message": "Too many requests, please try again later"
  }
}
```

**範例**:

匿名留言：

```bash
curl -X POST http://localhost:3000/api/messages \
  -H "Content-Type: application/json" \
  -d '{
    "content": "這是一則匿名留言",
    "nickname": "匿名使用者"
  }'
```

實名留言：

```bash
curl -X POST http://localhost:3000/api/messages \
  -H "Content-Type: application/json" \
  -H "Authorization: Bearer YOUR_TOKEN" \
  -d '{
    "content": "這是一則實名留言",
    "nickname": "testuser",
    "isAnonymous": false,
    "isPrivate": false
  }'
```

私人留言：

```bash
curl -X POST http://localhost:3000/api/messages \
  -H "Content-Type: application/json" \
  -H "Authorization: Bearer YOUR_TOKEN" \
  -d '{
    "content": "這是一則私人留言",
    "nickname": "testuser",
    "isAnonymous": false,
    "isPrivate": true
  }'
```

回覆留言：

```bash
curl -X POST http://localhost:3000/api/messages \
  -H "Content-Type: application/json" \
  -H "Authorization: Bearer YOUR_TOKEN" \
  -d '{
    "content": "這是一則回覆",
    "nickname": "testuser",
    "parentId": "parent-message-uuid",
    "taggedUserId": "tagged-user-uuid"
  }'
```

---

#### 2.2 查詢留言列表

取得分頁的留言列表。匿名使用者只能看到公開留言，已登入使用者可以看到公開留言和自己的私人留言。

**端點**: `GET /api/messages`

**需要驗證**: 選填

**請求標頭**:

```
Authorization: Bearer <token> (選填)
```

**查詢參數**:

- `page`: 頁碼（預設 1）
- `limit`: 每頁筆數（預設 20，最大 100）
- `includeReplies`: 是否包含回覆（預設 true）

**成功回應**: `200 OK`

```json
{
  "messages": [
    {
      "messageId": "uuid",
      "content": "留言內容",
      "nickname": "testuser",
      "createdAt": "2024-01-15T10:30:00.000Z",
      "isPrivate": false,
      "isAnonymous": false,
      "userId": "uuid (若為實名)",
      "replyCount": 3,
      "isBookmarked": false,
      "replies": [
        {
          "messageId": "uuid",
          "content": "回覆內容",
          "nickname": "user2",
          "createdAt": "2024-01-15T10:35:00.000Z",
          "isAnonymous": false,
          "userId": "uuid",
          "taggedUser": {
            "userId": "uuid",
            "username": "testuser"
          }
        }
      ]
    }
  ],
  "pagination": {
    "currentPage": 1,
    "totalPages": 5,
    "totalCount": 100,
    "limit": 20
  }
}
```

**範例**:

匿名查詢：

```bash
curl http://localhost:3000/api/messages
```

已登入查詢：

```bash
curl http://localhost:3000/api/messages \
  -H "Authorization: Bearer YOUR_TOKEN"
```

分頁查詢：

```bash
curl "http://localhost:3000/api/messages?page=2&limit=10"
```

不包含回覆：

```bash
curl "http://localhost:3000/api/messages?includeReplies=false"
```

---

#### 2.3 查詢單一留言

取得特定留言的詳細資訊，包含所有回覆。

**端點**: `GET /api/messages/:messageId`

**需要驗證**: 選填

**請求標頭**:

```
Authorization: Bearer <token> (選填)
```

**路徑參數**:

- `messageId`: 留言 ID (UUID)

**成功回應**: `200 OK`

```json
{
  "messageId": "uuid",
  "content": "留言內容",
  "nickname": "testuser",
  "createdAt": "2024-01-15T10:30:00.000Z",
  "isPrivate": false,
  "isAnonymous": false,
  "userId": "uuid",
  "replies": [
    {
      "messageId": "uuid",
      "content": "回覆內容",
      "nickname": "user2",
      "createdAt": "2024-01-15T10:35:00.000Z",
      "isAnonymous": false,
      "userId": "uuid"
    }
  ]
}
```

**錯誤回應**:

`404 Not Found` - 留言不存在

```json
{
  "error": {
    "code": "MESSAGE_NOT_FOUND",
    "message": "Message not found"
  }
}
```

`403 Forbidden` - 無權限存取私人留言

```json
{
  "error": {
    "code": "FORBIDDEN",
    "message": "You don't have permission to access this message"
  }
}
```

**範例**:

```bash
curl http://localhost:3000/api/messages/550e8400-e29b-41d4-a716-446655440000 \
  -H "Authorization: Bearer YOUR_TOKEN"
```

---

#### 2.4 查詢與我有關的留言

取得與已登入使用者相關的所有留言，包括：

1. 使用者建立的所有留言（包括主留言和回覆，無論實名或匿名）
2. 回覆使用者留言的所有回覆
3. 標記使用者的所有留言

**端點**: `GET /api/messages/related`

**需要驗證**: 是

**請求標頭**:

```
Authorization: Bearer <token>
```

**查詢參數**:

- `page`: 頁碼（預設 1）
- `limit`: 每頁筆數（預設 20）

**成功回應**: `200 OK`

```json
{
  "messages": [
    {
      "messageId": "uuid",
      "content": "留言內容",
      "nickname": "testuser",
      "createdAt": "2024-01-15T10:30:00.000Z",
      "isAnonymous": false,
      "userId": "uuid",
      "relationType": "created",
      "parentMessage": null
    },
    {
      "messageId": "uuid",
      "content": "回覆內容",
      "nickname": "user2",
      "createdAt": "2024-01-15T10:35:00.000Z",
      "isAnonymous": false,
      "userId": "uuid",
      "relationType": "replied",
      "parentMessage": {
        "messageId": "uuid",
        "content": "原始留言",
        "nickname": "testuser"
      }
    }
  ],
  "pagination": {
    "currentPage": 1,
    "totalPages": 3,
    "totalCount": 50,
    "limit": 20
  }
}
```

**欄位說明**:

- `relationType`: 關聯類型
  - `created`: 使用者建立的留言
  - `replied`: 回覆使用者留言的回覆
  - `tagged`: 標記使用者的留言
- `parentMessage`: 若為回覆，包含父留言資訊

**錯誤回應**:

`401 Unauthorized` - 未提供有效 token

```json
{
  "error": {
    "code": "MISSING_TOKEN",
    "message": "Authentication required"
  }
}
```

**範例**:

```bash
curl http://localhost:3000/api/messages/related \
  -H "Authorization: Bearer YOUR_TOKEN"
```

分頁查詢：

```bash
curl "http://localhost:3000/api/messages/related?page=2&limit=10" \
  -H "Authorization: Bearer YOUR_TOKEN"
```

---

### 3. 收藏相關

#### 3.1 新增收藏

將留言加入收藏清單。

**端點**: `POST /api/bookmarks/:messageId`

**需要驗證**: 是

**請求標頭**:

```
Authorization: Bearer <token>
```

**路徑參數**:

- `messageId`: 要收藏的留言 ID (UUID)

**成功回應**: `201 Created`

```json
{
  "bookmarkId": "uuid",
  "messageId": "uuid",
  "userId": "uuid",
  "createdAt": "2024-01-15T10:30:00.000Z"
}
```

**錯誤回應**:

`401 Unauthorized` - 未提供有效 token

```json
{
  "error": {
    "code": "MISSING_TOKEN",
    "message": "Authentication required"
  }
}
```

`404 Not Found` - 留言不存在

```json
{
  "error": {
    "code": "MESSAGE_NOT_FOUND",
    "message": "Message not found"
  }
}
```

`409 Conflict` - 已經收藏過此留言

```json
{
  "error": {
    "code": "BOOKMARK_EXISTS",
    "message": "Message already bookmarked"
  }
}
```

**範例**:

```bash
curl -X POST http://localhost:3000/api/bookmarks/550e8400-e29b-41d4-a716-446655440000 \
  -H "Authorization: Bearer YOUR_TOKEN"
```

---

#### 3.2 移除收藏

從收藏清單中移除留言。

**端點**: `DELETE /api/bookmarks/:messageId`

**需要驗證**: 是

**請求標頭**:

```
Authorization: Bearer <token>
```

**路徑參數**:

- `messageId`: 要取消收藏的留言 ID (UUID)

**成功回應**: `204 No Content`

（無回應主體）

**錯誤回應**:

`401 Unauthorized` - 未提供有效 token

```json
{
  "error": {
    "code": "MISSING_TOKEN",
    "message": "Authentication required"
  }
}
```

`404 Not Found` - 收藏不存在

```json
{
  "error": {
    "code": "BOOKMARK_NOT_FOUND",
    "message": "Bookmark not found"
  }
}
```

**範例**:

```bash
curl -X DELETE http://localhost:3000/api/bookmarks/550e8400-e29b-41d4-a716-446655440000 \
  -H "Authorization: Bearer YOUR_TOKEN"
```

---

#### 3.3 查詢收藏列表

取得使用者的所有收藏留言。

**端點**: `GET /api/bookmarks`

**需要驗證**: 是

**請求標頭**:

```
Authorization: Bearer <token>
```

**查詢參數**:

- `page`: 頁碼（預設 1）
- `limit`: 每頁筆數（預設 20）

**成功回應**: `200 OK`

```json
{
  "bookmarks": [
    {
      "bookmarkId": "uuid",
      "createdAt": "2024-01-15T10:30:00.000Z",
      "message": {
        "messageId": "uuid",
        "content": "留言內容",
        "nickname": "testuser",
        "createdAt": "2024-01-15T09:00:00.000Z",
        "isPrivate": false,
        "isAnonymous": false,
        "userId": "uuid"
      }
    }
  ],
  "pagination": {
    "currentPage": 1,
    "totalPages": 2,
    "totalCount": 30,
    "limit": 20
  }
}
```

**錯誤回應**:

`401 Unauthorized` - 未提供有效 token

```json
{
  "error": {
    "code": "MISSING_TOKEN",
    "message": "Authentication required"
  }
}
```

**範例**:

```bash
curl http://localhost:3000/api/bookmarks \
  -H "Authorization: Bearer YOUR_TOKEN"
```

分頁查詢：

```bash
curl "http://localhost:3000/api/bookmarks?page=2&limit=10" \
  -H "Authorization: Bearer YOUR_TOKEN"
```

---

### 4. 用戶查詢相關

#### 4.1 查詢所有用戶列表

取得所有已註冊用戶的基本資料和統計資訊。

**端點**: `GET /api/users`

**需要驗證**: 否

**請求標頭**:

```
Content-Type: application/json
```

**成功回應**: `200 OK`

```json
{
  "success": true,
  "message": "找到 8 個已註冊用戶",
  "data": {
    "users": [
      {
        "userId": "d720cf04-fbbd-41d0-8425-093c2ab8037c",
        "username": "風間徹",
        "email": "toru.kazama@example.com",
        "createdAt": "2026-03-05T06:16:04.873Z",
        "updatedAt": "2026-03-05T06:16:04.873Z",
        "_count": {
          "messages": 4,
          "bookmarks": 0
        }
      }
    ],
    "statistics": {
      "totalUsers": 8,
      "totalMessages": 11,
      "totalBookmarks": 0,
      "averageMessagesPerUser": "1.38",
      "averageBookmarksPerUser": "0.00"
    }
  }
}
```

**欄位說明**:

- `userId`: 用戶唯一標識符
- `username`: 用戶名稱
- `email`: 用戶電子郵件
- `createdAt`: 註冊時間
- `updatedAt`: 最後更新時間
- `_count.messages`: 用戶發布的留言數量
- `_count.bookmarks`: 用戶收藏的數量
- `statistics`: 整體統計資訊

**錯誤回應**:

`500 Internal Server Error` - 伺服器錯誤

```json
{
  "success": false,
  "message": "獲取用戶列表失敗",
  "error": "錯誤詳情"
}
```

**範例**:

```bash
curl http://localhost:3000/api/users
```

---

#### 4.2 查詢特定用戶詳細資料

取得指定用戶的詳細資料，包含最近的公開留言。

**端點**: `GET /api/users/:userId`

**需要驗證**: 否

**請求標頭**:

```
Content-Type: application/json
```

**路徑參數**:

- `userId`: 用戶唯一標識符 (UUID)

**成功回應**: `200 OK`

```json
{
  "success": true,
  "message": "獲取用戶 風間徹 的資料成功",
  "data": {
    "user": {
      "userId": "d720cf04-fbbd-41d0-8425-093c2ab8037c",
      "username": "風間徹",
      "email": "toru.kazama@example.com",
      "createdAt": "2026-03-05T06:16:04.873Z",
      "updatedAt": "2026-03-05T06:16:04.873Z",
      "_count": {
        "messages": 4,
        "bookmarks": 0
      },
      "messages": [
        {
          "messageId": "0ef737a1-2f4a-4a8f-8e2a-73c5a3e979ca",
          "content": "準備期中考試，有人要一起讀書嗎？",
          "nickname": "風間徹",
          "createdAt": "2026-03-05T06:21:42.746Z",
          "isPrivate": false,
          "isAnonymous": false
        }
      ]
    },
    "recentMessages": "同上 messages 陣列"
  }
}
```

**欄位說明**:

- `messages`: 用戶最近的5條公開留言
- `recentMessages`: 與 messages 相同（為相容性保留）

**錯誤回應**:

`404 Not Found` - 用戶不存在

```json
{
  "success": false,
  "message": "用戶不存在"
}
```

`500 Internal Server Error` - 伺服器錯誤

```json
{
  "success": false,
  "message": "獲取用戶詳細資料失敗",
  "error": "錯誤詳情"
}
```

**範例**:

```bash
curl http://localhost:3000/api/users/d720cf04-fbbd-41d0-8425-093c2ab8037c
```

---

## 錯誤處理

### 統一錯誤格式

所有錯誤回應遵循以下格式：

```json
{
  "error": {
    "code": "ERROR_CODE",
    "message": "人類可讀的錯誤訊息",
    "details": {
      // 選填：額外的錯誤細節
    }
  }
}
```

### HTTP 狀態碼

| 狀態碼 | 說明                  | 使用情境                                 |
| ------ | --------------------- | ---------------------------------------- |
| 200    | OK                    | 請求成功                                 |
| 201    | Created               | 資源建立成功                             |
| 204    | No Content            | 請求成功但無回應內容（如刪除操作）       |
| 400    | Bad Request           | 請求格式錯誤、缺少必要欄位、欄位驗證失敗 |
| 401    | Unauthorized          | 缺少 JWT token 或 token 無效             |
| 403    | Forbidden             | 無權限存取資源                           |
| 404    | Not Found             | 請求的資源不存在                         |
| 409    | Conflict              | 資源衝突（如重複註冊）                   |
| 429    | Too Many Requests     | 超過速率限制                             |
| 500    | Internal Server Error | 伺服器內部錯誤                           |

### 常見錯誤代碼

| 錯誤代碼                   | HTTP 狀態 | 說明             |
| -------------------------- | --------- | ---------------- |
| `INVALID_INPUT`            | 400       | 輸入格式錯誤     |
| `MISSING_FIELD`            | 400       | 缺少必要欄位     |
| `INVALID_EMAIL`            | 400       | Email 格式無效   |
| `PASSWORD_TOO_SHORT`       | 400       | 密碼長度不足     |
| `CONTENT_TOO_LONG`         | 400       | 內容超過長度限制 |
| `MISSING_TOKEN`            | 401       | 缺少 JWT token   |
| `INVALID_TOKEN`            | 401       | JWT token 無效   |
| `TOKEN_EXPIRED`            | 401       | JWT token 已過期 |
| `INVALID_CREDENTIALS`      | 401       | 登入憑證錯誤     |
| `FORBIDDEN`                | 403       | 無權限存取       |
| `INSUFFICIENT_PERMISSIONS` | 403       | 權限不足         |
| `USER_NOT_FOUND`           | 404       | 使用者不存在     |
| `MESSAGE_NOT_FOUND`        | 404       | 留言不存在       |
| `BOOKMARK_NOT_FOUND`       | 404       | 收藏不存在       |
| `USER_EXISTS`              | 409       | 使用者已存在     |
| `BOOKMARK_EXISTS`          | 409       | 已收藏過此留言   |
| `RATE_LIMIT_EXCEEDED`      | 429       | 超過速率限制     |
| `INTERNAL_ERROR`           | 500       | 伺服器內部錯誤   |
| `DATABASE_ERROR`           | 500       | 資料庫錯誤       |

---

## 速率限制

為防止濫用，API 實施以下速率限制：

### 留言建立限制

- **限制**: 每個使用者（或 IP）每分鐘最多 5 則留言
- **識別方式**:
  - 已登入使用者：使用 `userId`
  - 匿名使用者：使用 IP 位址
- **超過限制**: 回傳 `429 Too Many Requests`
- **重置時間**: 1 分鐘後自動重置

### 回應標頭

當接近或超過速率限制時，回應會包含以下標頭：

```
X-RateLimit-Limit: 5
X-RateLimit-Remaining: 2
X-RateLimit-Reset: 1642248000
```

- `X-RateLimit-Limit`: 時間窗口內的最大請求數
- `X-RateLimit-Remaining`: 剩餘可用請求數
- `X-RateLimit-Reset`: 限制重置的時間戳（Unix timestamp）

---

## 資料驗證規則

### 使用者相關

| 欄位       | 規則                         |
| ---------- | ---------------------------- |
| `username` | 3-20字元，只允許英數字和底線 |
| `email`    | 必須是有效的 email 格式      |
| `password` | 8-50字元                     |

### 留言相關

| 欄位           | 規則                                      |
| -------------- | ----------------------------------------- |
| `content`      | 1-1000字元，不可為空                      |
| `nickname`     | 1-50字元，不可為空                        |
| `isAnonymous`  | 布林值，需登入才能設定                    |
| `isPrivate`    | 布林值，需登入才能設定                    |
| `parentId`     | 必須是有效的 UUID，且對應的留言必須存在   |
| `taggedUserId` | 必須是有效的 UUID，且對應的使用者必須存在 |

---

## 分頁

所有回傳列表的端點都支援分頁。

### 查詢參數

- `page`: 頁碼，從 1 開始（預設 1）
- `limit`: 每頁筆數（預設 20，最大 100）

### 回應格式

```json
{
  "data": [...],
  "pagination": {
    "currentPage": 1,
    "totalPages": 5,
    "totalCount": 100,
    "limit": 20
  }
}
```

### 範例

```bash
# 第一頁，每頁 20 筆
curl "http://localhost:3000/api/messages?page=1&limit=20"

# 第二頁，每頁 10 筆
curl "http://localhost:3000/api/messages?page=2&limit=10"
```

---

## 排序

### 留言列表

留言預設依建立時間由新到舊排序（最新的在前）。

### 回覆列表

回覆預設依建立時間由舊到新排序（最早的在前）。

### 收藏列表

收藏預設依收藏時間由新到舊排序（最新收藏的在前）。

---

## 使用範例

### 完整工作流程範例

#### 1. 註冊新使用者

```bash
curl -X POST http://localhost:3000/api/auth/register \
  -H "Content-Type: application/json" \
  -d '{
    "username": "alice",
    "email": "alice@example.com",
    "password": "securepass123"
  }'
```

回應：

```json
{
  "userId": "550e8400-e29b-41d4-a716-446655440000",
  "username": "alice",
  "token": "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9..."
}
```

儲存 token 供後續使用。

#### 2. 建立公開實名留言

```bash
curl -X POST http://localhost:3000/api/messages \
  -H "Content-Type: application/json" \
  -H "Authorization: Bearer eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9..." \
  -d '{
    "content": "大家好！這是我的第一則留言",
    "nickname": "alice",
    "isAnonymous": false,
    "isPrivate": false
  }'
```

#### 3. 建立匿名留言（已登入）

```bash
curl -X POST http://localhost:3000/api/messages \
  -H "Content-Type: application/json" \
  -H "Authorization: Bearer eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9..." \
  -d '{
    "content": "這是一則匿名留言，但我已登入",
    "nickname": "神秘訪客",
    "isAnonymous": true,
    "isPrivate": false
  }'
```

#### 4. 回覆留言

```bash
curl -X POST http://localhost:3000/api/messages \
  -H "Content-Type: application/json" \
  -H "Authorization: Bearer eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9..." \
  -d '{
    "content": "@alice 很高興認識你！",
    "nickname": "alice",
    "parentId": "parent-message-uuid",
    "taggedUserId": "alice-user-uuid"
  }'
```

#### 5. 收藏留言

```bash
curl -X POST http://localhost:3000/api/bookmarks/message-uuid \
  -H "Authorization: Bearer eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9..."
```

#### 6. 查詢收藏列表

```bash
curl http://localhost:3000/api/bookmarks \
  -H "Authorization: Bearer eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9..."
```

#### 7. 查詢與我有關的留言

```bash
curl http://localhost:3000/api/messages/related \
  -H "Authorization: Bearer eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9..."
```

---

## 測試工具

### 使用 curl

本文件中的所有範例都使用 curl。curl 是命令列工具，適合快速測試。

### 使用 Postman

1. 匯入 API 端點到 Postman
2. 在 Collection 層級設定環境變數：
   - `baseUrl`: `http://localhost:3000`
   - `token`: 登入後取得的 JWT token
3. 在需要驗證的請求中，設定 Authorization header：
   - Type: Bearer Token
   - Token: `{{token}}`

### 使用 JavaScript/TypeScript

```typescript
// 註冊使用者
const registerResponse = await fetch(
  "http://localhost:3000/api/auth/register",
  {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      username: "alice",
      email: "alice@example.com",
      password: "securepass123",
    }),
  },
);

const { token } = await registerResponse.json();

// 建立留言
const messageResponse = await fetch("http://localhost:3000/api/messages", {
  method: "POST",
  headers: {
    "Content-Type": "application/json",
    Authorization: `Bearer ${token}`,
  },
  body: JSON.stringify({
    content: "這是一則留言",
    nickname: "alice",
    isAnonymous: false,
    isPrivate: false,
  }),
});

const message = await messageResponse.json();
console.log(message);
```

---

## 安全性考量

### HTTPS

生產環境必須使用 HTTPS 加密所有 API 請求，保護敏感資訊（如密碼、JWT token）。

### JWT Token 保護

- 不要在 URL 中傳遞 token
- 使用 Authorization header 傳遞 token
- 在客戶端安全儲存 token（如 httpOnly cookie 或 secure storage）
- Token 過期後需要重新登入

### 密碼要求

- 最少 8 字元
- 建議包含大小寫字母、數字和特殊字元
- 伺服器使用 bcrypt 加密儲存

### CORS

API 設定了 CORS 政策，只允許特定來源的請求。開發環境可能允許所有來源，但生產環境應限制為前端網域。

### 輸入驗證

所有使用者輸入都會經過驗證和清理，防止：

- SQL Injection
- XSS 攻擊
- 過長輸入導致的 DoS

---

## 常見問題 (FAQ)

### Q1: 如何取得 JWT token？

A: 透過 `/api/auth/register` 註冊或 `/api/auth/login` 登入，回應會包含 token。

### Q2: Token 過期後怎麼辦？

A: Token 預設有效期為 7 天。過期後需要重新登入取得新 token。

### Q3: 匿名留言和匿名模式（已登入）有什麼差別？

A:

- **匿名留言**：不需登入，系統不記錄建立者
- **匿名模式（已登入）**：需登入，系統會記錄建立者但不對外顯示 userId

### Q4: 如何建立私人留言？

A: 必須登入，並在建立留言時設定 `isPrivate: true`。

### Q5: 回覆可以是匿名的嗎？

A: 可以。回覆留言時可以選擇實名或匿名模式（需登入）。

### Q6: 如何回覆第二層留言？

A: 系統限制回覆深度為一層。回覆第二層留言時，`parentId` 會自動設定為第一層留言，並使用 `taggedUserId` 標記被回覆的使用者。

### Q7: 速率限制如何計算？

A:

- 已登入使用者：以 `userId` 計算
- 匿名使用者：以 IP 位址計算
- 限制：每分鐘最多 5 則留言

### Q8: 如何查看我建立的所有留言（包括匿名的）？

A: 使用 `/api/messages/related` 端點，會回傳你建立的所有留言，無論是實名或匿名。

### Q9: 收藏的留言被刪除後會怎樣？

A: 收藏關聯會自動被移除（資料庫級聯刪除）。

### Q10: API 支援哪些內容類型？

A: 目前只支援 `application/json`。

---

## 版本歷史

### v1.0.0 (2024-01-15)

初始版本，包含以下功能：

- ✅ 使用者註冊與登入
- ✅ JWT 身份驗證
- ✅ 匿名留言
- ✅ 實名/匿名模式（已登入）
- ✅ 私人/公開留言
- ✅ 留言回覆（一層）
- ✅ 使用者標記
- ✅ 留言查詢（分頁、過濾）
- ✅ 與我有關的留言
- ✅ 收藏功能
- ✅ 速率限制
- ✅ 錯誤處理

---

## 技術支援

### 問題回報

如遇到 API 問題，請提供以下資訊：

1. API 端點和 HTTP 方法
2. 請求標頭和主體
3. 回應狀態碼和內容
4. 錯誤訊息
5. 時間戳

### 聯絡方式

- Email: support@example.com
- GitHub Issues: https://github.com/your-repo/issues

---

## 附錄

### A. 完整的 TypeScript 型別定義

```typescript
// User
interface User {
  userId: string;
  username: string;
  email: string;
  createdAt: string;
}

// Message
interface Message {
  messageId: string;
  content: string;
  nickname: string;
  isPrivate: boolean;
  isAnonymous: boolean;
  userId?: string;
  parentId?: string;
  taggedUserId?: string;
  createdAt: string;
  replyCount?: number;
  isBookmarked?: boolean;
  replies?: Message[];
}

// Bookmark
interface Bookmark {
  bookmarkId: string;
  userId: string;
  messageId: string;
  createdAt: string;
  message?: Message;
}

// Pagination
interface Pagination {
  currentPage: number;
  totalPages: number;
  totalCount: number;
  limit: number;
}

// API Responses
interface AuthResponse {
  userId: string;
  username: string;
  token: string;
}

interface MessagesResponse {
  messages: Message[];
  pagination: Pagination;
}

interface BookmarksResponse {
  bookmarks: Bookmark[];
  pagination: Pagination;
}

// 用戶相關回應
interface UsersResponse {
  success: boolean;
  message: string;
  data: {
    users: User[];
    statistics: {
      totalUsers: number;
      totalMessages: number;
      totalBookmarks: number;
      averageMessagesPerUser: string;
      averageBookmarksPerUser: string;
    };
  };
}

interface UserDetailResponse {
  success: boolean;
  message: string;
  data: {
    user: User & {
      _count: {
        messages: number;
        bookmarks: number;
      };
      messages: Message[];
    };
    recentMessages: Message[];
  };
}

interface ErrorResponse {
  error: {
    code: string;
    message: string;
    details?: any;
  };
}
```

### B. HTTP 狀態碼快速參考

- `2xx`: 成功
  - `200 OK`: 請求成功
  - `201 Created`: 資源建立成功
  - `204 No Content`: 成功但無內容
- `4xx`: 客戶端錯誤
  - `400 Bad Request`: 請求格式錯誤
  - `401 Unauthorized`: 未授權
  - `403 Forbidden`: 禁止存取
  - `404 Not Found`: 資源不存在
  - `409 Conflict`: 資源衝突
  - `429 Too Many Requests`: 超過速率限制
- `5xx`: 伺服器錯誤
  - `500 Internal Server Error`: 伺服器錯誤

---

**文件版本**: 1.0.0  
**最後更新**: 2024-01-15  
**維護者**: Message Board API Team
