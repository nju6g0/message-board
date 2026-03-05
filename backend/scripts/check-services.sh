#!/bin/bash

echo "🔍 檢查本地服務狀態..."
echo ""

# 檢查 PostgreSQL
echo "📊 PostgreSQL:"
if pg_isready -h localhost -p 5432 > /dev/null 2>&1; then
    echo "  ✅ PostgreSQL 正在執行"
else
    echo "  ❌ PostgreSQL 未執行"
    echo "     請執行: brew services start postgresql@14"
    echo "     或使用: docker-compose up -d"
fi
echo ""

# 檢查 Redis
echo "🔴 Redis:"
if redis-cli ping > /dev/null 2>&1; then
    echo "  ✅ Redis 正在執行"
else
    echo "  ❌ Redis 未執行"
    echo "     請執行: brew services start redis"
    echo "     或使用: docker-compose up -d"
fi
echo ""

# 檢查 .env 檔案
echo "⚙️  環境設定:"
if [ -f .env ]; then
    echo "  ✅ .env 檔案存在"
else
    echo "  ❌ .env 檔案不存在"
    echo "     請執行: cp .env.example .env"
    echo "     並編輯 .env 設定資料庫連線資訊"
fi
echo ""

# 檢查 node_modules
echo "📦 依賴套件:"
if [ -d node_modules ]; then
    echo "  ✅ node_modules 已安裝"
else
    echo "  ❌ node_modules 未安裝"
    echo "     請執行: npm install"
fi
echo ""

# 檢查 Prisma Client
echo "🔧 Prisma Client:"
if [ -d node_modules/.prisma/client ]; then
    echo "  ✅ Prisma Client 已生成"
else
    echo "  ❌ Prisma Client 未生成"
    echo "     請執行: npm run prisma:generate"
fi
echo ""

echo "✨ 檢查完成！"
echo ""
echo "如果所有服務都正常，請執行："
echo "  npm run dev"
