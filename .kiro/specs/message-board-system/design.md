# 設計文件：留言板系統

## 概述

本留言板系統採用前後端分離架構，後端提供 RESTful API 服務，部署於 AWS 雲端平台。系統支援匿名與實名留言、私人與公開留言、留言回覆、收藏功能，並具備防洗版機制。前端使用 Next.js 開發，透過 API 與後端互動。

### 技術堆疊

**後端：**
- Runtime: Node.js 18.x
- Framework: Express.js
- 身份驗證: JWT (jsonwebtoken)
- 密碼加密: bcrypt
- 資料庫: PostgreSQL (AWS RDS)
- ORM: Prisma
- 速率限制: express-rate-limit + Redis

**部署：**
- 運算: AWS Lambda + API Gateway (Serverless)
- 資料庫: AWS RDS PostgreSQL
- 快取: AWS ElastiCache (Redis)
- 基礎設施: AWS CDK (TypeScript)

**API 文件：**
- OpenAPI 3.0 規格
- Swagger UI

## 架構

### 系統架構圖

```
┌─────────────┐
│   前端      │
│  Next.js    │
└──────┬──────┘
       │ HTTPS
       ▼
┌─────────────────────────────┐
│   AWS API Gateway           │
│   - CORS 設定               │
│   - 請求驗證                │
│   - 速率限制                │
└──────┬──────────────────────┘
       │
       ▼
┌─────────────────────────────┐
│   AWS Lambda Functions      │
│   - 身份驗證中介層          │
│   - 業務邏輯處理            │
│   - 錯誤處理                │
└──────┬──────────────────────┘
       │
       ├──────────┬─────────────┐
       ▼          ▼             ▼
┌──────────┐ ┌─────────┐ ┌──────────┐
│ RDS      │ │ Redis   │ │CloudWatch│
│PostgreSQL│ │快取/限流│ │   日誌   │
└──────────┘ └─────────┘ └──────────┘
```

### 資料流程

1. **匿名留言流程：**
   - 前端 → API Gateway → Lambda → 速率限制檢查（Redis）→ 資料庫寫入 → 回傳結果

2. **註冊使用者留言流程：**
   - 前端（含 JWT）→ API Gateway → Lambda → JWT 驗證 → 速率限制檢查 → 資料庫寫入 → 回傳結果

3. **查詢留言流程：**
   - 前端 → API Gateway → Lambda → 權限檢查 → 資料庫查詢（含快取）→ 回傳結果

## 元件與介面

### 1. API 端點設計

#### 1.1 身份驗證相關

```
POST /api/auth/register
Request:
{
  "username": "string (3-20字元)",
  "email": "string (有效email格式)",
  "password": "string (8-50字元)"
}
Response: 201 Created
{
  "userId": "uuid",
  "username": "string",
  "token": "jwt_token"
}
```

```
POST /api/auth/login
Request:
{
  "email": "string",
  "password": "string"
}
Response: 200 OK
{
  "userId": "uuid",
  "username": "string",
  "token": "jwt_token"
}
```

#### 1.2 留言相關

```
POST /api/messages
Headers: Authorization: Bearer <token> (選填)
Request:
{
  "content": "string (1-1000字元)",
  "nickname": "string (1-50字元)",
  "isAnonymous": "boolean (預設false，需登入)",
  "isPrivate": "boolean (預設false，需登入)",
  "parentId": "uuid (選填，回覆時使用)",
  "taggedUserId": "uuid (選填，標記使用者)"
}
Response: 201 Created
{
  "messageId": "uuid",
  "content": "string",
  "nickname": "string",
  "createdAt": "ISO8601 timestamp",
  "isPrivate": "boolean",
  "isAnonymous": "boolean",
  "userId": "uuid (若為實名且已登入)",
  "parentId": "uuid (若為回覆)"
}

註：回覆留言（parentId 不為空）也可以選擇實名或匿名模式。
匿名回覆不會顯示 userId，實名回覆會顯示 userId。
```

```
GET /api/messages
Headers: Authorization: Bearer <token> (選填)
Query Parameters:
  - page: number (預設1)
  - limit: number (預設20，最大100)
  - includeReplies: boolean (預設true)
Response: 200 OK
{
  "messages": [
    {
      "messageId": "uuid",
      "content": "string",
      "nickname": "string",
      "createdAt": "ISO8601 timestamp",
      "isPrivate": "boolean",
      "isAnonymous": "boolean",
      "userId": "uuid (若為實名且已登入)",
      "replyCount": "number",
      "isBookmarked": "boolean (需登入)",
      "replies": [
        {
          "messageId": "uuid",
          "content": "string",
          "nickname": "string",
          "createdAt": "ISO8601 timestamp",
          "isAnonymous": "boolean",
          "userId": "uuid (若為實名)",
          "taggedUser": {
            "userId": "uuid",
            "username": "string"
          }
        }
      ]
    }
  ],
  "pagination": {
    "currentPage": "number",
    "totalPages": "number",
    "totalCount": "number"
  }
}

註：回覆也包含 isAnonymous 欄位，用於標示該回覆是實名或匿名。
```

```
GET /api/messages/:messageId
Headers: Authorization: Bearer <token> (選填)
Response: 200 OK
{
  "messageId": "uuid",
  "content": "string",
  "nickname": "string",
  "createdAt": "ISO8601 timestamp",
  "isPrivate": "boolean",
  "userId": "uuid (若為實名)",
  "replies": [...]
}
```

#### 1.3 收藏相關

```
POST /api/bookmarks/:messageId
Headers: Authorization: Bearer <token> (必填)
Response: 201 Created
{
  "bookmarkId": "uuid",
  "messageId": "uuid",
  "createdAt": "ISO8601 timestamp"
}
```

```
DELETE /api/bookmarks/:messageId
Headers: Authorization: Bearer <token> (必填)
Response: 204 No Content
```

```
GET /api/bookmarks
Headers: Authorization: Bearer <token> (必填)
Query Parameters:
  - page: number (預設1)
  - limit: number (預設20)
Response: 200 OK
{
  "bookmarks": [
    {
      "bookmarkId": "uuid",
      "message": { /* 完整留言物件 */ },
      "createdAt": "ISO8601 timestamp"
    }
  ],
  "pagination": { /* 分頁資訊 */ }
}
```

#### 1.4 與我有關的留言

```
GET /api/messages/related
Headers: Authorization: Bearer <token> (必填)
Query Parameters:
  - page: number (預設1)
  - limit: number (預設20)
Response: 200 OK
{
  "messages": [
    {
      "messageId": "uuid",
      "content": "string",
      "nickname": "string",
      "createdAt": "ISO8601 timestamp",
      "isAnonymous": "boolean",
      "userId": "uuid (若為實名)",
      "relationType": "created|replied|tagged",
      "parentMessage": { /* 若為回覆，包含父留言資訊 */ }
    }
  ],
  "pagination": { /* 分頁資訊 */ }
}

註：此端點會回傳：
1. 使用者建立的所有留言（包括主留言和回覆）
2. 回覆使用者留言的所有回覆
3. 標記使用者的所有留言
無論這些留言/回覆是實名或匿名，只要是該使用者建立的都會顯示。
```

### 2. 中介層元件

#### 2.1 身份驗證中介層 (authMiddleware)

```typescript
interface AuthMiddleware {
  // 驗證 JWT token 並將使用者資訊附加到請求物件
  verifyToken(req, res, next): void
  
  // 選擇性驗證（允許匿名存取，但若有 token 則驗證）
  optionalAuth(req, res, next): void
}
```

#### 2.2 速率限制中介層 (rateLimitMiddleware)

```typescript
interface RateLimitMiddleware {
  // 檢查並記錄請求次數
  checkLimit(req, res, next): void
  
  // 取得識別鍵（IP 或使用者 ID）
  getIdentifier(req): string
  
  // 檢查是否超過限制
  isRateLimited(identifier: string): Promise<boolean>
  
  // 記錄請求
  recordRequest(identifier: string): Promise<void>
}
```

#### 2.3 錯誤處理中介層 (errorMiddleware)

```typescript
interface ErrorMiddleware {
  // 統一錯誤處理
  handleError(err, req, res, next): void
  
  // 格式化錯誤回應
  formatErrorResponse(err): ErrorResponse
}

interface ErrorResponse {
  error: {
    code: string
    message: string
    details?: any
  }
}
```

### 3. 服務層元件

#### 3.1 身份驗證服務 (AuthService)

```typescript
interface AuthService {
  // 註冊新使用者
  register(username: string, email: string, password: string): Promise<User>
  
  // 使用者登入
  login(email: string, password: string): Promise<{user: User, token: string}>
  
  // 產生 JWT token
  generateToken(userId: string): string
  
  // 驗證 JWT token
  verifyToken(token: string): Promise<TokenPayload>
  
  // 雜湊密碼
  hashPassword(password: string): Promise<string>
  
  // 驗證密碼
  verifyPassword(password: string, hash: string): Promise<boolean>
}
```

#### 3.2 留言服務 (MessageService)

```typescript
interface MessageService {
  // 建立留言
  createMessage(data: CreateMessageDto, userId?: string): Promise<Message>
  
  // 取得留言列表
  getMessages(userId?: string, page: number, limit: number): Promise<PaginatedMessages>
  
  // 取得單一留言
  getMessage(messageId: string, userId?: string): Promise<Message>
  
  // 取得與使用者有關的留言
  getRelatedMessages(userId: string, page: number, limit: number): Promise<PaginatedMessages>
  
  // 驗證留言權限
  canAccessMessage(message: Message, userId?: string): boolean
}
```

#### 3.3 收藏服務 (BookmarkService)

```typescript
interface BookmarkService {
  // 新增收藏
  addBookmark(userId: string, messageId: string): Promise<Bookmark>
  
  // 移除收藏
  removeBookmark(userId: string, messageId: string): Promise<void>
  
  // 取得使用者的收藏列表
  getBookmarks(userId: string, page: number, limit: number): Promise<PaginatedBookmarks>
  
  // 檢查是否已收藏
  isBookmarked(userId: string, messageId: string): Promise<boolean>
}
```

#### 3.4 速率限制服務 (RateLimitService)

```typescript
interface RateLimitService {
  // 檢查是否超過限制
  checkLimit(identifier: string): Promise<boolean>
  
  // 記錄請求
  recordRequest(identifier: string): Promise<void>
  
  // 取得剩餘配額
  getRemainingQuota(identifier: string): Promise<number>
  
  // 重置限制（用於測試）
  resetLimit(identifier: string): Promise<void>
}
```

## 資料模型

### 資料庫架構 (PostgreSQL)

#### Users 表

```sql
CREATE TABLE users (
  user_id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  username VARCHAR(20) UNIQUE NOT NULL,
  email VARCHAR(255) UNIQUE NOT NULL,
  password_hash VARCHAR(255) NOT NULL,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX idx_users_email ON users(email);
CREATE INDEX idx_users_username ON users(username);
```

#### Messages 表

```sql
CREATE TABLE messages (
  message_id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID REFERENCES users(user_id) ON DELETE SET NULL,
  parent_id UUID REFERENCES messages(message_id) ON DELETE CASCADE,
  tagged_user_id UUID REFERENCES users(user_id) ON DELETE SET NULL,
  content TEXT NOT NULL CHECK (char_length(content) >= 1 AND char_length(content) <= 1000),
  nickname VARCHAR(50) NOT NULL,
  is_anonymous BOOLEAN DEFAULT FALSE,
  is_private BOOLEAN DEFAULT FALSE,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX idx_messages_created_at ON messages(created_at DESC);
CREATE INDEX idx_messages_user_id ON messages(user_id);
CREATE INDEX idx_messages_parent_id ON messages(parent_id);
CREATE INDEX idx_messages_tagged_user_id ON messages(tagged_user_id);
CREATE INDEX idx_messages_visibility ON messages(is_private, created_at DESC);
```

#### Bookmarks 表

```sql
CREATE TABLE bookmarks (
  bookmark_id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES users(user_id) ON DELETE CASCADE,
  message_id UUID NOT NULL REFERENCES messages(message_id) ON DELETE CASCADE,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
  UNIQUE(user_id, message_id)
);

CREATE INDEX idx_bookmarks_user_id ON bookmarks(user_id, created_at DESC);
CREATE INDEX idx_bookmarks_message_id ON bookmarks(message_id);
```

### Prisma Schema

```prisma
datasource db {
  provider = "postgresql"
  url      = env("DATABASE_URL")
}

generator client {
  provider = "prisma-client-js"
}

model User {
  userId       String    @id @default(uuid()) @map("user_id")
  username     String    @unique @db.VarChar(20)
  email        String    @unique @db.VarChar(255)
  passwordHash String    @map("password_hash") @db.VarChar(255)
  createdAt    DateTime  @default(now()) @map("created_at")
  updatedAt    DateTime  @updatedAt @map("updated_at")
  
  messages     Message[] @relation("MessageAuthor")
  taggedIn     Message[] @relation("TaggedUser")
  bookmarks    Bookmark[]
  
  @@map("users")
}

model Message {
  messageId     String    @id @default(uuid()) @map("message_id")
  userId        String?   @map("user_id")
  parentId      String?   @map("parent_id")
  taggedUserId  String?   @map("tagged_user_id")
  content       String    @db.Text
  nickname      String    @db.VarChar(50)
  isAnonymous   Boolean   @default(false) @map("is_anonymous")
  isPrivate     Boolean   @default(false) @map("is_private")
  createdAt     DateTime  @default(now()) @map("created_at")
  updatedAt     DateTime  @updatedAt @map("updated_at")
  
  user          User?     @relation("MessageAuthor", fields: [userId], references: [userId], onDelete: SetNull)
  parent        Message?  @relation("MessageReplies", fields: [parentId], references: [messageId], onDelete: Cascade)
  replies       Message[] @relation("MessageReplies")
  taggedUser    User?     @relation("TaggedUser", fields: [taggedUserId], references: [userId], onDelete: SetNull)
  bookmarks     Bookmark[]
  
  @@index([createdAt(sort: Desc)])
  @@index([userId])
  @@index([parentId])
  @@index([taggedUserId])
  @@index([isPrivate, createdAt(sort: Desc)])
  @@map("messages")
}

model Bookmark {
  bookmarkId String   @id @default(uuid()) @map("bookmark_id")
  userId     String   @map("user_id")
  messageId  String   @map("message_id")
  createdAt  DateTime @default(now()) @map("created_at")
  
  user       User     @relation(fields: [userId], references: [userId], onDelete: Cascade)
  message    Message  @relation(fields: [messageId], references: [messageId], onDelete: Cascade)
  
  @@unique([userId, messageId])
  @@index([userId, createdAt(sort: Desc)])
  @@index([messageId])
  @@map("bookmarks")
}
```

### Redis 資料結構

```
# 速率限制
rate_limit:{identifier} -> {
  count: number,
  expiry: timestamp
}

# 快取留言列表（選用）
messages:page:{page}:limit:{limit} -> JSON string
TTL: 60 seconds
```

## 正確性屬性

*屬性（Property）是指在系統所有有效執行過程中都應該成立的特性或行為，本質上是對系統應該做什麼的形式化陳述。屬性作為人類可讀規格與機器可驗證正確性保證之間的橋樑。*

### 核心功能屬性

**屬性 1：匿名留言建立**
*對於任何*有效的留言內容和暱稱，當匿名使用者提交留言時，系統應該成功建立留言並儲存至資料庫，且該留言的可見性應設定為公開。
**驗證需求：1.1, 1.4**

**屬性 2：留言資料完整性**
*對於任何*建立的留言，系統回傳的留言物件應該包含所有必要欄位：messageId（唯一識別碼）、nickname（暱稱）、content（內容）、createdAt（建立時間）、isPrivate（可見性設定）。
**驗證需求：7.1, 7.2, 7.3, 7.4, 7.5**

**屬性 3：註冊使用者的留言關聯**
*對於任何*由已登入使用者建立的留言，系統應該在資料庫中正確記錄建立者的 userId，無論該留言顯示為實名或匿名。
**驗證需求：3.4, 7.6**

**屬性 4：回覆留言的父子關聯**
*對於任何*回覆留言，系統應該正確儲存 parentId 欄位，指向被回覆的父留言。
**驗證需求：7.7, 9.1**

### 身份驗證屬性

**屬性 5：輸入驗證拒絕無效資料**
*對於任何*格式無效的註冊資料（如無效 email 格式、過短密碼、過長使用者名稱），系統應該拒絕註冊請求並回傳適當的錯誤訊息。
**驗證需求：2.1**

**屬性 6：密碼加密儲存**
*對於任何*註冊的使用者，系統應該使用 bcrypt 加密儲存密碼，資料庫中的 passwordHash 欄位不應等於明文密碼。
**驗證需求：2.2, 15.1**

**屬性 7：登入憑證驗證**
*對於任何*已註冊的使用者，使用正確的密碼登入應該成功並回傳 JWT token，使用錯誤的密碼應該失敗並回傳錯誤。
**驗證需求：2.3, 2.4**

**屬性 8：JWT token 往返一致性**
*對於任何*使用者，生成 JWT token 後再驗證該 token，應該得到相同的使用者 ID。
**驗證需求：2.5**

### 留言模式屬性

**屬性 9：暱稱根據模式正確設定**
*對於任何*已登入使用者建立的留言或回覆，當選擇實名模式時，留言的 nickname 應該等於使用者的 username；當選擇匿名模式時，nickname 應該等於使用者提供的自訂暱稱。
**驗證需求：3.2, 3.3**

### 可見性與存取控制屬性

**屬性 10：私人留言存取限制**
*對於任何*設定為私人的留言，只有留言建立者能夠查看該留言，其他使用者（包括已登入和匿名使用者）嘗試存取應該被拒絕或在列表中不可見。
**驗證需求：4.2**

**屬性 11：公開留言全域可見**
*對於任何*設定為公開的留言，所有使用者（包括匿名使用者）都應該能夠查看該留言。
**驗證需求：4.3**

**屬性 12：匿名使用者查詢過濾**
*對於任何*匿名使用者的留言列表查詢，回傳結果應該只包含公開留言（isPrivate = false），不應包含任何私人留言。
**驗證需求：4.4**

**屬性 13：已登入使用者查詢包含自己的私人留言**
*對於任何*已登入使用者的留言列表查詢，回傳結果應該包含所有公開留言以及該使用者自己建立的私人留言。
**驗證需求：4.5**

### 收藏功能屬性

**屬性 14：收藏往返一致性**
*對於任何*使用者和留言，執行收藏操作後應該能在收藏列表中找到該留言，執行取消收藏後該留言應該從收藏列表中移除。
**驗證需求：5.1, 5.2**

**屬性 15：收藏列表完整性**
*對於任何*使用者，查詢收藏列表應該回傳該使用者所有已收藏的留言，且只包含已收藏的留言。
**驗證需求：5.3**

**屬性 16：留言刪除級聯清理收藏**
*對於任何*被刪除的留言，所有相關的收藏關聯應該自動被移除，不應在資料庫中留下孤立的收藏記錄。
**驗證需求：5.4**

### 與我有關的留言屬性

**屬性 17：與我有關的留言完整性**
*對於任何*已登入使用者，查詢「與我有關的留言」應該回傳：(1) 該使用者建立的所有留言（包括主留言和回覆，無論實名或匿名），(2) 所有回覆該使用者留言的回覆，(3) 所有標記該使用者的留言。
**驗證需求：6.1, 6.2, 6.3**

**屬性 18：相關留言排序**
*對於任何*使用者的「與我有關的留言」查詢結果，所有留言應該依建立時間由新到舊排序。
**驗證需求：6.4**

### 排序屬性

**屬性 19：查詢結果時間排序**
*對於任何*留言列表查詢（包括主留言列表、回覆列表），回傳的留言應該依 createdAt 欄位由新到舊排序（較新的留言在前）。
**驗證需求：8.1, 8.2**

### 回覆機制屬性

**屬性 20：回覆深度限制**
*對於任何*回覆第二層留言的操作，系統應該將該回覆的 parentId 設定為第一層留言（而非第二層留言），並正確設定 taggedUserId 指向被回覆的使用者。
**驗證需求：9.2, 9.4**

**屬性 21：留言回覆查詢完整性**
*對於任何*留言，查詢該留言時應該回傳所有第一層回覆（parentId 等於該留言 ID 的留言）。
**驗證需求：9.3**

**屬性 22：標記使用者驗證**
*對於任何*包含使用者標記的回覆，系統應該驗證被標記的使用者存在，若使用者不存在應該拒絕該回覆請求。
**驗證需求：9.5**

### 速率限制屬性

**屬性 23：速率限制執行**
*對於任何*使用者（匿名或已登入），在 1 分鐘時間窗口內提交超過 5 則留言時，第 6 則及之後的留言請求應該被拒絕並回傳 429 Too Many Requests；在限制內的留言應該成功建立。
**驗證需求：10.1, 10.2, 10.3, 10.6**

**屬性 24：匿名使用者速率限制識別**
*對於任何*來自相同 IP 位址的匿名留言請求，系統應該將它們視為同一使用者並共享速率限制配額。
**驗證需求：10.4**

**屬性 25：已登入使用者速率限制識別**
*對於任何*已登入使用者，無論從哪個 IP 位址發送請求，系統應該使用 userId 作為識別依據並共享速率限制配額。
**驗證需求：10.5**

### 授權與錯誤處理屬性

**屬性 26：未授權存取拒絕**
*對於任何*需要身份驗證的端點（如收藏、與我有關的留言），當請求不包含有效的 JWT token 時，系統應該回傳 401 Unauthorized。
**驗證需求：11.5, 14.2**

**屬性 27：無權限操作拒絕**
*對於任何*使用者嘗試存取其他使用者的私人留言時，系統應該回傳 403 Forbidden 或在列表中不顯示該留言。
**驗證需求：14.3**

**屬性 28：資源不存在錯誤**
*對於任何*請求不存在的資源（如不存在的 messageId），系統應該回傳 404 Not Found。
**驗證需求：14.4**

**屬性 29：格式錯誤請求拒絕**
*對於任何*格式錯誤的 API 請求（如缺少必要欄位、欄位類型錯誤、超過長度限制），系統應該回傳 400 Bad Request 和詳細的錯誤訊息。
**驗證需求：14.1, 15.5**

**屬性 30：錯誤回應格式一致性**
*對於任何*錯誤回應，系統應該回傳包含 error.code 和 error.message 欄位的 JSON 物件，提供人類可讀的錯誤訊息。
**驗證需求：14.7**

### 安全性屬性

**屬性 31：輸入清理防止注入攻擊**
*對於任何*使用者輸入（留言內容、暱稱等），系統應該正確清理和驗證輸入，防止 SQL Injection 和 XSS 攻擊，惡意輸入應該被轉義或拒絕。
**驗證需求：15.3**

### 資料一致性屬性

**屬性 32：並發操作資料一致性**
*對於任何*並發的資料修改操作（如同時收藏同一留言、同時建立回覆），系統應該使用交易機制確保資料一致性，不應出現重複記錄或資料損壞。
**驗證需求：12.6**


## 錯誤處理

### 錯誤回應格式

所有錯誤回應遵循統一格式：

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

### HTTP 狀態碼對應

| 狀態碼 | 錯誤類型 | 使用情境 |
|--------|----------|----------|
| 400 | Bad Request | 請求格式錯誤、缺少必要欄位、欄位驗證失敗 |
| 401 | Unauthorized | 缺少 JWT token 或 token 無效 |
| 403 | Forbidden | 無權限存取資源（如存取他人私人留言） |
| 404 | Not Found | 請求的資源不存在 |
| 429 | Too Many Requests | 超過速率限制 |
| 500 | Internal Server Error | 伺服器內部錯誤 |

### 錯誤代碼定義

```typescript
enum ErrorCode {
  // 驗證錯誤 (400)
  INVALID_INPUT = 'INVALID_INPUT',
  MISSING_FIELD = 'MISSING_FIELD',
  INVALID_EMAIL = 'INVALID_EMAIL',
  PASSWORD_TOO_SHORT = 'PASSWORD_TOO_SHORT',
  CONTENT_TOO_LONG = 'CONTENT_TOO_LONG',
  
  // 身份驗證錯誤 (401)
  MISSING_TOKEN = 'MISSING_TOKEN',
  INVALID_TOKEN = 'INVALID_TOKEN',
  TOKEN_EXPIRED = 'TOKEN_EXPIRED',
  INVALID_CREDENTIALS = 'INVALID_CREDENTIALS',
  
  // 授權錯誤 (403)
  FORBIDDEN = 'FORBIDDEN',
  INSUFFICIENT_PERMISSIONS = 'INSUFFICIENT_PERMISSIONS',
  
  // 資源錯誤 (404)
  USER_NOT_FOUND = 'USER_NOT_FOUND',
  MESSAGE_NOT_FOUND = 'MESSAGE_NOT_FOUND',
  
  // 速率限制 (429)
  RATE_LIMIT_EXCEEDED = 'RATE_LIMIT_EXCEEDED',
  
  // 伺服器錯誤 (500)
  INTERNAL_ERROR = 'INTERNAL_ERROR',
  DATABASE_ERROR = 'DATABASE_ERROR'
}
```

### 錯誤處理流程

1. **輸入驗證層**：在請求進入業務邏輯前驗證所有輸入
2. **業務邏輯層**：拋出特定的業務錯誤（如資源不存在）
3. **錯誤中介層**：捕獲所有錯誤，轉換為統一格式，記錄日誌
4. **回應客戶端**：回傳適當的 HTTP 狀態碼和錯誤訊息

### 日誌記錄

- 所有 4xx 錯誤：記錄 warning 級別日誌
- 所有 5xx 錯誤：記錄 error 級別日誌，包含完整堆疊追蹤
- 使用 CloudWatch 集中管理日誌
- 敏感資訊（如密碼）不應出現在日誌中


## 測試策略

### 雙重測試方法

本系統採用單元測試與屬性測試相輔相成的策略：

**單元測試（Unit Tests）**：
- 驗證特定範例、邊界情況和錯誤條件
- 測試具體的業務邏輯場景
- 測試元件之間的整合點
- 使用 Jest 測試框架

**屬性測試（Property-Based Tests）**：
- 驗證跨所有輸入的通用屬性
- 透過隨機化提供全面的輸入覆蓋
- 每個屬性測試最少執行 100 次迭代
- 使用 fast-check 屬性測試庫

兩者互補：單元測試捕捉具體錯誤，屬性測試驗證一般正確性。

### 屬性測試配置

**測試庫選擇**：fast-check (JavaScript/TypeScript)

**配置要求**：
- 每個屬性測試最少 100 次迭代（因為使用隨機化）
- 每個測試必須標記對應的設計文件屬性
- 標記格式：`Feature: message-board-system, Property {number}: {property_text}`

**範例**：

```typescript
import fc from 'fast-check';

describe('Message Board Properties', () => {
  // Feature: message-board-system, Property 1: 匿名留言建立
  it('should create anonymous messages with public visibility', () => {
    fc.assert(
      fc.property(
        fc.string({ minLength: 1, maxLength: 1000 }), // content
        fc.string({ minLength: 1, maxLength: 50 }),   // nickname
        async (content, nickname) => {
          const message = await createAnonymousMessage({ content, nickname });
          
          expect(message.messageId).toBeDefined();
          expect(message.content).toBe(content);
          expect(message.nickname).toBe(nickname);
          expect(message.isPrivate).toBe(false);
        }
      ),
      { numRuns: 100 }
    );
  });
  
  // Feature: message-board-system, Property 8: JWT token 往返一致性
  it('should maintain user ID consistency through JWT round trip', () => {
    fc.assert(
      fc.property(
        fc.uuid(), // userId
        async (userId) => {
          const token = generateToken(userId);
          const decoded = await verifyToken(token);
          
          expect(decoded.userId).toBe(userId);
        }
      ),
      { numRuns: 100 }
    );
  });
});
```

### 測試覆蓋範圍

**必須測試的領域**：

1. **身份驗證與授權**
   - 單元測試：具體的登入/註冊場景
   - 屬性測試：JWT 往返一致性、密碼加密

2. **留言 CRUD 操作**
   - 單元測試：建立、讀取、更新、刪除的具體案例
   - 屬性測試：資料完整性、排序、可見性規則

3. **存取控制**
   - 單元測試：特定的權限檢查場景
   - 屬性測試：私人/公開留言的存取規則

4. **速率限制**
   - 單元測試：達到限制的具體場景
   - 屬性測試：限制執行的一致性

5. **回覆機制**
   - 單元測試：一層和二層回覆的具體案例
   - 屬性測試：回覆深度限制、父子關聯

6. **錯誤處理**
   - 單元測試：各種錯誤情況的具體案例
   - 屬性測試：錯誤回應格式一致性

### 整合測試

使用 Supertest 進行 API 端點的整合測試：

```typescript
import request from 'supertest';
import { app } from '../src/app';

describe('POST /api/messages', () => {
  it('should create a message and return 201', async () => {
    const response = await request(app)
      .post('/api/messages')
      .send({
        content: 'Test message',
        nickname: 'TestUser'
      });
    
    expect(response.status).toBe(201);
    expect(response.body.messageId).toBeDefined();
  });
});
```

### 測試資料庫

- 使用 PostgreSQL 測試容器（Testcontainers）
- 每個測試套件前重置資料庫
- 使用交易回滾確保測試隔離

### CI/CD 整合

- 所有測試在 PR 合併前必須通過
- 測試覆蓋率目標：80% 以上
- 屬性測試在 CI 環境中執行完整的 100 次迭代


## AWS 部署架構

### 架構選擇：Serverless (Lambda + API Gateway)

選擇 Serverless 架構的原因：
- 自動擴展，無需管理伺服器
- 按使用量付費，成本效益高
- 適合流量波動的應用
- 快速部署和迭代

### 基礎設施元件

#### 1. AWS Lambda Functions

```
message-board-api/
├── functions/
│   ├── auth/
│   │   ├── register.ts      # POST /api/auth/register
│   │   └── login.ts         # POST /api/auth/login
│   ├── messages/
│   │   ├── create.ts        # POST /api/messages
│   │   ├── list.ts          # GET /api/messages
│   │   ├── get.ts           # GET /api/messages/:id
│   │   └── related.ts       # GET /api/messages/related
│   └── bookmarks/
│       ├── add.ts           # POST /api/bookmarks/:messageId
│       ├── remove.ts        # DELETE /api/bookmarks/:messageId
│       └── list.ts          # GET /api/bookmarks
```

**Lambda 配置**：
- Runtime: Node.js 18.x
- Memory: 512 MB
- Timeout: 30 seconds
- Environment Variables:
  - `DATABASE_URL`: RDS 連線字串
  - `REDIS_URL`: ElastiCache 連線字串
  - `JWT_SECRET`: JWT 簽章密鑰
  - `JWT_EXPIRES_IN`: Token 過期時間（如 "7d"）

#### 2. AWS API Gateway

**配置**：
- REST API 類型
- 區域端點（Regional）
- 啟用 CORS：
  ```json
  {
    "allowOrigins": ["https://your-frontend-domain.com"],
    "allowMethods": ["GET", "POST", "PUT", "DELETE", "OPTIONS"],
    "allowHeaders": ["Content-Type", "Authorization"],
    "maxAge": 3600
  }
  ```
- 請求驗證：啟用請求體驗證
- API Key：選用，用於額外的速率限制

**路由配置**：
```
/api/auth/register     -> Lambda: auth-register
/api/auth/login        -> Lambda: auth-login
/api/messages          -> Lambda: messages-list (GET) / messages-create (POST)
/api/messages/{id}     -> Lambda: messages-get
/api/messages/related  -> Lambda: messages-related
/api/bookmarks         -> Lambda: bookmarks-list
/api/bookmarks/{id}    -> Lambda: bookmarks-add (POST) / bookmarks-remove (DELETE)
```

#### 3. AWS RDS (PostgreSQL)

**配置**：
- Engine: PostgreSQL 14
- Instance Class: db.t3.micro（開發）/ db.t3.small（生產）
- Storage: 20 GB SSD（可自動擴展）
- Multi-AZ: 生產環境啟用
- Backup: 自動備份，保留 7 天
- VPC: 私有子網路，僅允許 Lambda 存取

**連線池**：
- 使用 RDS Proxy 管理連線池
- 減少 Lambda 冷啟動時的連線開銷

#### 4. AWS ElastiCache (Redis)

**配置**：
- Engine: Redis 7.x
- Node Type: cache.t3.micro（開發）/ cache.t3.small（生產）
- Cluster Mode: 停用（單節點）
- VPC: 私有子網路，僅允許 Lambda 存取

**用途**：
- 速率限制計數器
- 選用：留言列表快取

#### 5. AWS CloudWatch

**日誌群組**：
- `/aws/lambda/message-board-auth-register`
- `/aws/lambda/message-board-messages-create`
- 等等（每個 Lambda 一個日誌群組）

**指標與告警**：
- Lambda 錯誤率 > 5%：發送告警
- API Gateway 4xx 錯誤率 > 10%：發送告警
- RDS CPU 使用率 > 80%：發送告警
- Lambda 並發執行數接近限制：發送告警

#### 6. AWS Secrets Manager

儲存敏感資訊：
- `message-board/database-url`
- `message-board/jwt-secret`
- `message-board/redis-url`

Lambda 函數透過 IAM 角色存取 Secrets Manager。

### Infrastructure as Code (AWS CDK)

使用 AWS CDK (TypeScript) 定義基礎設施：

```typescript
// lib/message-board-stack.ts
import * as cdk from 'aws-cdk-lib';
import * as lambda from 'aws-cdk-lib/aws-lambda';
import * as apigateway from 'aws-cdk-lib/aws-apigateway';
import * as rds from 'aws-cdk-lib/aws-rds';
import * as ec2 from 'aws-cdk-lib/aws-ec2';
import * as elasticache from 'aws-cdk-lib/aws-elasticache';

export class MessageBoardStack extends cdk.Stack {
  constructor(scope: cdk.App, id: string, props?: cdk.StackProps) {
    super(scope, id, props);

    // VPC
    const vpc = new ec2.Vpc(this, 'MessageBoardVPC', {
      maxAzs: 2,
      natGateways: 1
    });

    // RDS PostgreSQL
    const database = new rds.DatabaseInstance(this, 'MessageBoardDB', {
      engine: rds.DatabaseInstanceEngine.postgres({
        version: rds.PostgresEngineVersion.VER_14
      }),
      instanceType: ec2.InstanceType.of(
        ec2.InstanceClass.T3,
        ec2.InstanceSize.MICRO
      ),
      vpc,
      vpcSubnets: { subnetType: ec2.SubnetType.PRIVATE_WITH_EGRESS },
      multiAz: false, // 生產環境設為 true
      allocatedStorage: 20,
      maxAllocatedStorage: 100,
      deletionProtection: true // 生產環境
    });

    // ElastiCache Redis
    const redisSubnetGroup = new elasticache.CfnSubnetGroup(
      this,
      'RedisSubnetGroup',
      {
        description: 'Subnet group for Redis',
        subnetIds: vpc.privateSubnets.map(subnet => subnet.subnetId)
      }
    );

    const redis = new elasticache.CfnCacheCluster(this, 'MessageBoardRedis', {
      cacheNodeType: 'cache.t3.micro',
      engine: 'redis',
      numCacheNodes: 1,
      cacheSubnetGroupName: redisSubnetGroup.ref
    });

    // Lambda Layer (共用依賴)
    const sharedLayer = new lambda.LayerVersion(this, 'SharedLayer', {
      code: lambda.Code.fromAsset('layers/shared'),
      compatibleRuntimes: [lambda.Runtime.NODEJS_18_X]
    });

    // Lambda Functions
    const authRegisterFn = new lambda.Function(this, 'AuthRegister', {
      runtime: lambda.Runtime.NODEJS_18_X,
      handler: 'index.handler',
      code: lambda.Code.fromAsset('dist/functions/auth/register'),
      layers: [sharedLayer],
      vpc,
      environment: {
        DATABASE_URL: database.secret!.secretValueFromJson('connectionString').toString(),
        JWT_SECRET: process.env.JWT_SECRET!,
        JWT_EXPIRES_IN: '7d'
      },
      timeout: cdk.Duration.seconds(30),
      memorySize: 512
    });

    // 授予 Lambda 存取 RDS 的權限
    database.connections.allowFrom(authRegisterFn, ec2.Port.tcp(5432));

    // API Gateway
    const api = new apigateway.RestApi(this, 'MessageBoardAPI', {
      restApiName: 'Message Board API',
      defaultCorsPreflightOptions: {
        allowOrigins: apigateway.Cors.ALL_ORIGINS, // 生產環境應限制
        allowMethods: apigateway.Cors.ALL_METHODS,
        allowHeaders: ['Content-Type', 'Authorization']
      }
    });

    // API 路由
    const authResource = api.root.addResource('auth');
    const registerResource = authResource.addResource('register');
    registerResource.addMethod(
      'POST',
      new apigateway.LambdaIntegration(authRegisterFn)
    );

    // ... 其他路由和 Lambda 函數
  }
}
```

### 部署流程

1. **安裝依賴**：
   ```bash
   npm install
   ```

2. **建置 Lambda 函數**：
   ```bash
   npm run build
   ```

3. **執行資料庫遷移**：
   ```bash
   npx prisma migrate deploy
   ```

4. **部署基礎設施**：
   ```bash
   cdk deploy
   ```

5. **驗證部署**：
   ```bash
   curl https://your-api-gateway-url/api/health
   ```

### 環境管理

**開發環境**：
- Stack Name: `MessageBoardStack-Dev`
- 較小的實例規格
- 單一 AZ
- 較短的備份保留期

**生產環境**：
- Stack Name: `MessageBoardStack-Prod`
- 較大的實例規格
- Multi-AZ
- 較長的備份保留期
- 啟用刪除保護

### 成本估算（月費用，美國東部區域）

**開發環境**：
- Lambda: ~$5（假設 100 萬次請求）
- API Gateway: ~$3.50
- RDS db.t3.micro: ~$15
- ElastiCache cache.t3.micro: ~$12
- 資料傳輸: ~$5
- **總計：約 $40-50/月**

**生產環境**（中等流量）：
- Lambda: ~$20（假設 500 萬次請求）
- API Gateway: ~$17.50
- RDS db.t3.small (Multi-AZ): ~$60
- ElastiCache cache.t3.small: ~$25
- 資料傳輸: ~$15
- **總計：約 $140-160/月**

### 監控與維護

**CloudWatch Dashboard**：
- API 請求數量和延遲
- Lambda 執行時間和錯誤率
- RDS 連線數和 CPU 使用率
- Redis 記憶體使用率

**告警設定**：
- Lambda 錯誤率 > 5%
- API Gateway 5xx 錯誤 > 1%
- RDS CPU > 80%
- RDS 可用儲存空間 < 2GB

**定期維護**：
- 每週檢查 CloudWatch 日誌
- 每月檢查成本報告
- 每季度檢查安全性更新


## OpenAPI 規格

完整的 OpenAPI 3.0 規格文件將包含所有 API 端點的詳細定義。以下是規格文件的架構：

```yaml
openapi: 3.0.0
info:
  title: Message Board API
  version: 1.0.0
  description: 留言板系統 RESTful API
  contact:
    name: API Support
    email: support@example.com

servers:
  - url: https://api.example.com
    description: 生產環境
  - url: https://dev-api.example.com
    description: 開發環境

components:
  securitySchemes:
    BearerAuth:
      type: http
      scheme: bearer
      bearerFormat: JWT
  
  schemas:
    User:
      type: object
      properties:
        userId:
          type: string
          format: uuid
        username:
          type: string
          minLength: 3
          maxLength: 20
        email:
          type: string
          format: email
        createdAt:
          type: string
          format: date-time
    
    Message:
      type: object
      properties:
        messageId:
          type: string
          format: uuid
        content:
          type: string
          minLength: 1
          maxLength: 1000
        nickname:
          type: string
          minLength: 1
          maxLength: 50
        isPrivate:
          type: boolean
        isAnonymous:
          type: boolean
        userId:
          type: string
          format: uuid
          nullable: true
          description: 若為實名且已登入則顯示，匿名則為 null
        parentId:
          type: string
          format: uuid
          nullable: true
        taggedUserId:
          type: string
          format: uuid
          nullable: true
        createdAt:
          type: string
          format: date-time
        replyCount:
          type: integer
        isBookmarked:
          type: boolean
        replies:
          type: array
          items:
            $ref: '#/components/schemas/Message'
    
    Error:
      type: object
      properties:
        error:
          type: object
          properties:
            code:
              type: string
            message:
              type: string
            details:
              type: object

paths:
  /api/auth/register:
    post:
      summary: 註冊新使用者
      tags:
        - Authentication
      requestBody:
        required: true
        content:
          application/json:
            schema:
              type: object
              required:
                - username
                - email
                - password
              properties:
                username:
                  type: string
                  minLength: 3
                  maxLength: 20
                email:
                  type: string
                  format: email
                password:
                  type: string
                  minLength: 8
                  maxLength: 50
      responses:
        '201':
          description: 註冊成功
          content:
            application/json:
              schema:
                type: object
                properties:
                  userId:
                    type: string
                    format: uuid
                  username:
                    type: string
                  token:
                    type: string
        '400':
          description: 請求格式錯誤
          content:
            application/json:
              schema:
                $ref: '#/components/schemas/Error'
  
  /api/auth/login:
    post:
      summary: 使用者登入
      tags:
        - Authentication
      requestBody:
        required: true
        content:
          application/json:
            schema:
              type: object
              required:
                - email
                - password
              properties:
                email:
                  type: string
                  format: email
                password:
                  type: string
      responses:
        '200':
          description: 登入成功
          content:
            application/json:
              schema:
                type: object
                properties:
                  userId:
                    type: string
                    format: uuid
                  username:
                    type: string
                  token:
                    type: string
        '401':
          description: 登入憑證錯誤
          content:
            application/json:
              schema:
                $ref: '#/components/schemas/Error'
  
  /api/messages:
    get:
      summary: 取得留言列表
      tags:
        - Messages
      security:
        - BearerAuth: []
        - {}
      parameters:
        - name: page
          in: query
          schema:
            type: integer
            default: 1
            minimum: 1
        - name: limit
          in: query
          schema:
            type: integer
            default: 20
            minimum: 1
            maximum: 100
        - name: includeReplies
          in: query
          schema:
            type: boolean
            default: true
      responses:
        '200':
          description: 成功取得留言列表
          content:
            application/json:
              schema:
                type: object
                properties:
                  messages:
                    type: array
                    items:
                      $ref: '#/components/schemas/Message'
                  pagination:
                    type: object
                    properties:
                      currentPage:
                        type: integer
                      totalPages:
                        type: integer
                      totalCount:
                        type: integer
    
    post:
      summary: 建立新留言
      tags:
        - Messages
      security:
        - BearerAuth: []
        - {}
      requestBody:
        required: true
        content:
          application/json:
            schema:
              type: object
              required:
                - content
                - nickname
              properties:
                content:
                  type: string
                  minLength: 1
                  maxLength: 1000
                nickname:
                  type: string
                  minLength: 1
                  maxLength: 50
                isAnonymous:
                  type: boolean
                  default: false
                isPrivate:
                  type: boolean
                  default: false
                parentId:
                  type: string
                  format: uuid
                taggedUserId:
                  type: string
                  format: uuid
      responses:
        '201':
          description: 留言建立成功
          content:
            application/json:
              schema:
                $ref: '#/components/schemas/Message'
        '400':
          description: 請求格式錯誤
          content:
            application/json:
              schema:
                $ref: '#/components/schemas/Error'
        '429':
          description: 超過速率限制
          content:
            application/json:
              schema:
                $ref: '#/components/schemas/Error'
  
  /api/messages/{messageId}:
    get:
      summary: 取得單一留言
      tags:
        - Messages
      security:
        - BearerAuth: []
        - {}
      parameters:
        - name: messageId
          in: path
          required: true
          schema:
            type: string
            format: uuid
      responses:
        '200':
          description: 成功取得留言
          content:
            application/json:
              schema:
                $ref: '#/components/schemas/Message'
        '404':
          description: 留言不存在
          content:
            application/json:
              schema:
                $ref: '#/components/schemas/Error'
  
  /api/messages/related:
    get:
      summary: 取得與我有關的留言
      tags:
        - Messages
      security:
        - BearerAuth: []
      parameters:
        - name: page
          in: query
          schema:
            type: integer
            default: 1
        - name: limit
          in: query
          schema:
            type: integer
            default: 20
      responses:
        '200':
          description: 成功取得相關留言
          content:
            application/json:
              schema:
                type: object
                properties:
                  messages:
                    type: array
                    items:
                      $ref: '#/components/schemas/Message'
                  pagination:
                    type: object
        '401':
          description: 未授權
          content:
            application/json:
              schema:
                $ref: '#/components/schemas/Error'
  
  /api/bookmarks/{messageId}:
    post:
      summary: 收藏留言
      tags:
        - Bookmarks
      security:
        - BearerAuth: []
      parameters:
        - name: messageId
          in: path
          required: true
          schema:
            type: string
            format: uuid
      responses:
        '201':
          description: 收藏成功
          content:
            application/json:
              schema:
                type: object
                properties:
                  bookmarkId:
                    type: string
                    format: uuid
                  messageId:
                    type: string
                    format: uuid
                  createdAt:
                    type: string
                    format: date-time
        '401':
          description: 未授權
        '404':
          description: 留言不存在
    
    delete:
      summary: 取消收藏留言
      tags:
        - Bookmarks
      security:
        - BearerAuth: []
      parameters:
        - name: messageId
          in: path
          required: true
          schema:
            type: string
            format: uuid
      responses:
        '204':
          description: 取消收藏成功
        '401':
          description: 未授權
  
  /api/bookmarks:
    get:
      summary: 取得收藏列表
      tags:
        - Bookmarks
      security:
        - BearerAuth: []
      parameters:
        - name: page
          in: query
          schema:
            type: integer
            default: 1
        - name: limit
          in: query
          schema:
            type: integer
            default: 20
      responses:
        '200':
          description: 成功取得收藏列表
          content:
            application/json:
              schema:
                type: object
                properties:
                  bookmarks:
                    type: array
                    items:
                      type: object
                      properties:
                        bookmarkId:
                          type: string
                          format: uuid
                        message:
                          $ref: '#/components/schemas/Message'
                        createdAt:
                          type: string
                          format: date-time
                  pagination:
                    type: object
        '401':
          description: 未授權
```

### 前端整合指南

**1. 安裝 HTTP 客戶端**：
```bash
npm install axios
```

**2. 建立 API 客戶端**：
```typescript
// lib/api/client.ts (Next.js App Router)
import axios from 'axios';

const apiClient = axios.create({
  baseURL: process.env.NEXT_PUBLIC_API_URL || 'https://your-api-gateway-url',
  headers: {
    'Content-Type': 'application/json'
  }
});

// 請求攔截器：自動附加 JWT token
apiClient.interceptors.request.use((config) => {
  // 在客戶端元件中使用
  if (typeof window !== 'undefined') {
    const token = localStorage.getItem('authToken');
    if (token) {
      config.headers.Authorization = `Bearer ${token}`;
    }
  }
  return config;
});

// 回應攔截器：處理錯誤
apiClient.interceptors.response.use(
  (response) => response,
  (error) => {
    if (error.response?.status === 401) {
      // Token 過期，導向登入頁
      if (typeof window !== 'undefined') {
        localStorage.removeItem('authToken');
        window.location.href = '/login';
      }
    }
    return Promise.reject(error);
  }
);

export default apiClient;
```

**3. 使用範例**：
```typescript
// lib/api/messages.ts
import apiClient from './client';

// 註冊
export const register = async (username: string, email: string, password: string) => {
  const response = await apiClient.post('/api/auth/register', {
    username,
    email,
    password
  });
  if (typeof window !== 'undefined') {
    localStorage.setItem('authToken', response.data.token);
  }
  return response.data;
};

// 取得留言列表
export const getMessages = async (page = 1, limit = 20) => {
  const response = await apiClient.get('/api/messages', {
    params: { page, limit }
  });
  return response.data;
};

// 建立留言
export const createMessage = async (content: string, nickname: string) => {
  const response = await apiClient.post('/api/messages', {
    content,
    nickname
  });
  return response.data;
};
```

**4. Next.js 環境變數設定**：
```env
# .env.local
NEXT_PUBLIC_API_URL=https://your-api-gateway-url
```

**5. 在 Next.js 元件中使用**：
```typescript
// app/messages/page.tsx (App Router)
'use client';

import { useEffect, useState } from 'react';
import { getMessages } from '@/lib/api/messages';

export default function MessagesPage() {
  const [messages, setMessages] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchMessages = async () => {
      try {
        const data = await getMessages();
        setMessages(data.messages);
      } catch (error) {
        console.error('Failed to fetch messages:', error);
      } finally {
        setLoading(false);
      }
    };

    fetchMessages();
  }, []);

  if (loading) return <div>載入中...</div>;

  return (
    <div>
      {messages.map((message) => (
        <div key={message.messageId}>
          <h3>{message.nickname}</h3>
          <p>{message.content}</p>
        </div>
      ))}
    </div>
  );
}
```

## 總結

本設計文件提供了留言板系統的完整技術規格，包括：

- **架構設計**：前後端分離，Serverless 部署
- **API 設計**：RESTful API，完整的 OpenAPI 規格
- **資料模型**：PostgreSQL 資料庫架構，Prisma ORM
- **正確性屬性**：32 個可測試的屬性，涵蓋所有核心功能
- **錯誤處理**：統一的錯誤格式和 HTTP 狀態碼
- **測試策略**：單元測試 + 屬性測試的雙重方法
- **部署架構**：AWS Lambda + API Gateway + RDS + ElastiCache
- **前端整合**：完整的 API 客戶端範例

系統設計遵循最佳實踐，確保可擴展性、可維護性和安全性。
