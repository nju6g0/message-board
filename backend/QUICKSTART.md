# 🚀 快速啟動指南

## 最快速的方式（5 分鐘內啟動）

### 1. 安裝依賴
```bash
npm install
```

### 2. 啟動資料庫（使用 Docker）
```bash
docker-compose up -d
```

這會啟動：
- PostgreSQL (localhost:5432)
- Redis (localhost:6379)

### 3. 設定環境變數
```bash
cp .env.example .env
```

預設的 `.env.example` 已經設定好本地開發用的連線資訊，通常不需要修改。

### 4. 初始化資料庫
```bash
npm run prisma:migrate
```

### 5. 啟動伺服器
```bash
npm run dev
```

✅ 完成！伺服器現在運行在 `http://localhost:3000`

## 驗證安裝

### 測試健康檢查
```bash
curl http://localhost:3000/health
```

應該回傳：
```json
{
  "status": "ok",
  "timestamp": "2024-01-15T10:30:00.000Z"
}
```

### 執行測試
```bash
npm test
```

所有測試應該通過 ✅

## 快速測試 API

### 1. 註冊使用者
```bash
curl -X POST http://localhost:3000/api/auth/register \
  -H "Content-Type: application/json" \
  -d '{
    "username": "demo",
    "email": "demo@example.com",
    "password": "demo123456"
  }'
```

### 2. 建立匿名留言
```bash
curl -X POST http://localhost:3000/api/messages \
  -H "Content-Type: application/json" \
  -d '{
    "content": "Hello World!",
    "nickname": "Anonymous"
  }'
```

### 3. 查詢留言
```bash
curl http://localhost:3000/api/messages
```

## 常見問題

### Docker 未安裝？

手動啟動服務：

**PostgreSQL (macOS):**
```bash
brew install postgresql@14
brew services start postgresql@14
createdb message_board
```

**Redis (macOS):**
```bash
brew install redis
brew services start redis
```

### 埠號衝突？

修改 `.env` 中的 `PORT` 變數：
```env
PORT=3001
```

### 資料庫連線失敗？

檢查 PostgreSQL 是否正在執行：
```bash
pg_isready -h localhost -p 5432
```

檢查 Redis 是否正在執行：
```bash
redis-cli ping
```

## 下一步

- 📖 閱讀 [LOCAL_SETUP.md](./LOCAL_SETUP.md) 了解詳細的 API 使用方式
- 🧪 執行 `./scripts/test-api.sh` 測試所有 API 端點
- 🔧 使用 `npx prisma studio` 開啟資料庫管理介面
- 📚 查看 [README.md](./README.md) 了解完整的專案文件

## 停止服務

```bash
# 停止開發伺服器
Ctrl + C

# 停止 Docker 容器
docker-compose down
```

## 需要幫助？

- 檢查伺服器日誌（終端機輸出）
- 執行 `./scripts/check-services.sh` 檢查服務狀態
- 查看 [LOCAL_SETUP.md](./LOCAL_SETUP.md) 的常見問題章節
