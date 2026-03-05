# Message Board Backend API

留言板系統後端 API，支援匿名與實名留言、私人與公開留言、留言回覆、收藏功能。

## 技術堆疊

- **Runtime**: Node.js 18.x
- **Framework**: Express.js
- **Database**: PostgreSQL (AWS RDS)
- **ORM**: Prisma
- **Authentication**: JWT (jsonwebtoken)
- **Password Hashing**: bcrypt
- **Rate Limiting**: express-rate-limit + Redis
- **Deployment**: AWS Lambda + API Gateway

## 專案結構

```
backend/
├── src/
│   ├── functions/      # Lambda function handlers
│   ├── services/       # Business logic services
│   ├── middleware/     # Express middleware
│   ├── types/          # TypeScript type definitions
│   └── utils/          # Utility functions
│       ├── db.ts       # Database connection utility (Prisma Client singleton)
│       └── db.test.ts  # Database utility tests
├── prisma/
│   └── schema.prisma   # Prisma database schema
├── package.json
├── tsconfig.json
└── .env.example
```

## 資料庫連線

本專案使用 Prisma ORM 與 PostgreSQL 資料庫互動。資料庫連線採用單例模式（Singleton Pattern），確保在 Lambda 函數和開發環境中有效重用連線。

### 使用方式

#### 基本使用

```typescript
import { prisma } from './utils/db';

// 直接使用 prisma 實例
const users = await prisma.user.findMany();
```

#### 明確連線（含重試邏輯）

```typescript
import { connectDB } from './utils/db';

// 連線到資料庫，支援自動重試
await connectDB(5, 2000); // 5 次重試，每次間隔 2 秒
```

#### 健康檢查

```typescript
import { checkDBHealth } from './utils/db';

const isHealthy = await checkDBHealth();
if (!isHealthy) {
  console.error('Database is not healthy');
}
```

#### Lambda 函數中使用

```typescript
import { prisma } from './utils/db';

export async function handler(event: any) {
  // Prisma Client 已初始化為單例
  // 無需明確連線，Lambda 會自動重用連線
  const messages = await prisma.message.findMany();
  return { statusCode: 200, body: JSON.stringify(messages) };
}
```

#### Express 伺服器中使用

```typescript
import { connectDB, disconnectDB } from './utils/db';

async function startServer() {
  // 伺服器啟動時連線
  await connectDB();
  
  // 優雅關閉
  process.on('SIGTERM', async () => {
    await disconnectDB();
    process.exit(0);
  });
}
```

更多使用範例請參考 `src/utils/db.example.ts`。

## 本地開發設定

### 1. 安裝依賴

```bash
npm install
```

### 2. 設定環境變數

複製 `.env.example` 為 `.env` 並填入實際值：

```bash
cp .env.example .env
```

編輯 `.env` 檔案：

```env
DATABASE_URL="postgresql://username:password@localhost:5432/message_board?schema=public"
REDIS_URL="redis://localhost:6379"
JWT_SECRET="your-secret-key"
JWT_EXPIRES_IN="7d"
PORT="3000"
```

### 3. 啟動本地資料庫

使用 Docker Compose 啟動 PostgreSQL 和 Redis：

```bash
docker-compose up -d
```

### 4. 執行資料庫遷移

```bash
npm run prisma:migrate
npm run prisma:generate
```

### 5. 啟動開發伺服器

```bash
npm run dev
```

伺服器將在 `http://localhost:3000` 啟動。

## 測試

### 執行所有測試

```bash
npm test
```

### 執行測試並監聽變更

```bash
npm run test:watch
```

### 測試覆蓋率

```bash
npm test -- --coverage
```

## 建置

```bash
npm run build
```

建置後的檔案將輸出到 `dist/` 目錄。

## 部署

### 部署到 AWS

1. 安裝 AWS CDK：

```bash
npm install -g aws-cdk
```

2. 設定 AWS 憑證：

```bash
aws configure
```

3. 部署基礎設施：

```bash
cd infrastructure
cdk deploy
```

## API 文件

完整的 API 文件請參考 OpenAPI 規格：`docs/openapi.yaml`

### 主要端點

- `POST /api/auth/register` - 註冊新使用者
- `POST /api/auth/login` - 使用者登入
- `GET /api/messages` - 取得留言列表
- `POST /api/messages` - 建立新留言
- `GET /api/messages/:id` - 取得單一留言
- `GET /api/messages/related` - 取得與我有關的留言
- `POST /api/bookmarks/:messageId` - 收藏留言
- `DELETE /api/bookmarks/:messageId` - 取消收藏
- `GET /api/bookmarks` - 取得收藏列表

## 環境變數

| 變數名稱 | 說明 | 預設值 |
|---------|------|--------|
| `DATABASE_URL` | PostgreSQL 連線字串 | - |
| `REDIS_URL` | Redis 連線字串 | - |
| `JWT_SECRET` | JWT 簽章密鑰 | - |
| `JWT_EXPIRES_IN` | Token 過期時間 | `7d` |
| `PORT` | 伺服器埠號 | `3000` |
| `NODE_ENV` | 執行環境 | `development` |
| `RATE_LIMIT_WINDOW_MS` | 速率限制時間窗口（毫秒） | `60000` |
| `RATE_LIMIT_MAX_REQUESTS` | 速率限制最大請求數 | `5` |

## 授權

MIT
