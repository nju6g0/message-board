#!/bin/bash

API_URL="http://localhost:3000"

echo "🧪 測試 Message Board API"
echo "=========================="
echo ""

# 測試健康檢查
echo "1️⃣ 測試健康檢查..."
curl -s "$API_URL/health" | jq '.'
echo ""
echo ""

# 測試註冊
echo "2️⃣ 測試使用者註冊..."
REGISTER_RESPONSE=$(curl -s -X POST "$API_URL/api/auth/register" \
  -H "Content-Type: application/json" \
  -d '{
    "username": "testuser",
    "email": "test@example.com",
    "password": "password123"
  }')
echo "$REGISTER_RESPONSE" | jq '.'
TOKEN=$(echo "$REGISTER_RESPONSE" | jq -r '.token')
echo ""
echo "Token: $TOKEN"
echo ""
echo ""

# 測試登入
echo "3️⃣ 測試使用者登入..."
LOGIN_RESPONSE=$(curl -s -X POST "$API_URL/api/auth/login" \
  -H "Content-Type: application/json" \
  -d '{
    "email": "test@example.com",
    "password": "password123"
  }')
echo "$LOGIN_RESPONSE" | jq '.'
TOKEN=$(echo "$LOGIN_RESPONSE" | jq -r '.token')
echo ""
echo ""

# 測試建立匿名留言
echo "4️⃣ 測試建立匿名留言..."
ANON_MESSAGE=$(curl -s -X POST "$API_URL/api/messages" \
  -H "Content-Type: application/json" \
  -d '{
    "content": "這是一則匿名留言測試",
    "nickname": "匿名使用者"
  }')
echo "$ANON_MESSAGE" | jq '.'
ANON_MESSAGE_ID=$(echo "$ANON_MESSAGE" | jq -r '.messageId')
echo ""
echo ""

# 測試建立實名留言
echo "5️⃣ 測試建立實名留言..."
AUTH_MESSAGE=$(curl -s -X POST "$API_URL/api/messages" \
  -H "Content-Type: application/json" \
  -H "Authorization: Bearer $TOKEN" \
  -d '{
    "content": "這是一則實名留言測試",
    "nickname": "testuser",
    "isAnonymous": false,
    "isPrivate": false
  }')
echo "$AUTH_MESSAGE" | jq '.'
AUTH_MESSAGE_ID=$(echo "$AUTH_MESSAGE" | jq -r '.messageId')
echo ""
echo ""

# 測試查詢留言列表
echo "6️⃣ 測試查詢留言列表..."
curl -s "$API_URL/api/messages?page=1&limit=10" | jq '.'
echo ""
echo ""

# 測試新增收藏
echo "7️⃣ 測試新增收藏..."
curl -s -X POST "$API_URL/api/bookmarks/$AUTH_MESSAGE_ID" \
  -H "Authorization: Bearer $TOKEN" | jq '.'
echo ""
echo ""

# 測試查詢收藏列表
echo "8️⃣ 測試查詢收藏列表..."
curl -s "$API_URL/api/bookmarks" \
  -H "Authorization: Bearer $TOKEN" | jq '.'
echo ""
echo ""

# 測試查詢與我有關的留言
echo "9️⃣ 測試查詢與我有關的留言..."
curl -s "$API_URL/api/messages/related" \
  -H "Authorization: Bearer $TOKEN" | jq '.'
echo ""
echo ""

echo "✅ API 測試完成！"
