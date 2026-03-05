# 本地開發環境設定指南

## 前置需求

1. Node.js 18.x 或更高版本
2. PostgreSQL 資料庫
3. Redis 伺服器（用於速率限制）

## 快速開始

### 1. 安裝依賴

```bash
cd backend
npm install
```

### 2. 設定環境變數

複製 `.env.example` 並建立 `.env` 檔案：

```bash
cp .env.example .env
```

編輯 `.env` 檔案，設定以下變數：

```env
# 資料庫連線
DATABASE_URL="postgresql://username:password@localhost:5432/message_board?schema=public"

# JWT 設定
JWT_SECRET="your-secret-key-here"
JWT_EXPIRES_IN="7d"

# Redis 設定
REDIS_URL="redis://localhost:6379"

# 速率限制設定
RATE_LIMIT_WINDOW_MS=60000
RATE_LIMIT_MAX_REQUESTS=5

# 伺服器設定
PORT=3000
NODE_ENV=development
```

### 3. 啟動 PostgreSQL 和 Redis

#### 使用 Docker Compose（推薦）

```bash
docker-compose up -d
```

這會啟動：
- PostgreSQL (port 5432)
- Redis (port 6379)

#### 或手動啟動

**PostgreSQL:**
```bash
# macOS (使用 Homebrew)
brew services start postgresql@14

# 建立資料庫
createdb message_board
```

**Redis:**
```bash
# macOS (使用 Homebrew)
brew services start redis
```

### 4. 執行資料庫遷移

```bash
npm run prisma:migrate
```

這會：
- 建立資料庫表格（users, messages, bookmarks）
- 生成 Prisma Client

### 5. 啟動開發伺服器

```bash
npm run dev
```

伺服器會在 `http://localhost:3000` 啟動。

## API 端點測試

### 健康檢查

```bash
curl http://localhost:3000/health
```

### 註冊使用者

```bash
curl -X POST http://localhost:3000/api/auth/register \
  -H "Content-Type: application/json" \
  -d '{
    "username": "testuser",
    "email": "test@example.com",
    "password": "password123"
  }'
```

### 登入

```bash
curl -X POST http://localhost:3000/api/auth/login \
  -H "Content-Type: application/json" \
  -d '{
    "email": "test@example.com",
    "password": "password123"
  }'
```

回應會包含 JWT token，複製它用於後續請求。

### 建立匿名留言

```bash
curl -X POST http://localhost:3000/api/messages \
  -H "Content-Type: application/json" \
  -d '{
    "content": "這是一則匿名留言",
    "nickname": "匿名使用者"
  }'
```

### 建立已登入使用者的留言

```bash
curl -X POST http://localhost:3000/api/messages \
  -H "Content-Type: application/json" \
  -H "Authorization: Bearer YOUR_JWT_TOKEN" \
  -d '{
    "content": "這是一則實名留言",
    "nickname": "testuser",
    "isAnonymous": false,
    "isPrivate": false
  }'
```

### 查詢留言列表

```bash
# 匿名查詢（只看到公開留言）
curl http://localhost:3000/api/messages

# 已登入查詢（看到公開留言 + 自己的私人留言）
curl http://localhost:3000/api/messages \
  -H "Authorization: Bearer YOUR_JWT_TOKEN"

# 分頁查詢
curl "http://localhost:3000/api/messages?page=1&limit=10"
```

### 查詢單一留言

```bash
curl http://localhost:3000/api/messages/MESSAGE_ID \
  -H "Authorization: Bearer YOUR_JWT_TOKEN"
```

### 查詢與我有關的留言

```bash
curl http://localhost:3000/api/messages/related \
  -H "Authorization: Bearer YOUR_JWT_TOKEN"
```

### 新增收藏

```bash
curl -X POST http://localhost:3000/api/bookmarks/MESSAGE_ID \
  -H "Authorization: Bearer YOUR_JWT_TOKEN"
```

### 查詢收藏列表

```bash
curl http://localhost:3000/api/bookmarks \
  -H "Authorization: Bearer YOUR_JWT_TOKEN"
```

### 移除收藏

```bash
curl -X DELETE http://localhost:3000/api/bookmarks/MESSAGE_ID \
  -H "Authorization: Bearer YOUR_JWT_TOKEN"
```

## 執行測試

```bash
# 執行所有測試
npm test

# 執行測試並監看變更
npm run test:watch

# 執行特定測試檔案
npm test -- AuthService.test.ts
```

## 常見問題

### 1. 資料庫連線失敗

確認：
- PostgreSQL 正在執行
- `.env` 中的 `DATABASE_URL` 正確
- 資料庫已建立

### 2. Redis 連線失敗

確認：
- Redis 正在執行
- `.env` 中的 `REDIS_URL` 正確

如果不想使用 Redis，可以暫時註解掉速率限制中介層。

### 3. JWT token 無效

確認：
- `.env` 中的 `JWT_SECRET` 已設定
- Token 格式正確：`Bearer <token>`
- Token 未過期

## 開發工具

### Prisma Studio（資料庫 GUI）

```bash
npx prisma studio
```

會在 `http://localhost:5555` 開啟資料庫管理介面。

### API 測試工具

推薦使用：
- [Postman](https://www.postman.com/)
- [Insomnia](https://insomnia.rest/)
- [Thunder Client](https://www.thunderclient.com/) (VS Code 擴充功能)

## 已實作功能

✅ 使用者註冊與登入（JWT 驗證）
✅ 匿名留言建立
✅ 實名/匿名模式切換
✅ 私人/公開留言
✅ 留言回覆（最多一層）
✅ 留言查詢（含分頁、可見性過濾）
✅ 與我有關的留言查詢
✅ 收藏功能
✅ 速率限制（1分鐘5則）
✅ 錯誤處理與日誌

## 待實作功能

⏳ AWS Lambda 函數部署
⏳ AWS CDK 基礎設施
⏳ API Gateway 設定
⏳ 生產環境部署

## 技術支援

如有問題，請檢查：
1. 伺服器日誌（終端機輸出）
2. 資料庫連線狀態
3. Redis 連線狀態
4. 環境變數設定
