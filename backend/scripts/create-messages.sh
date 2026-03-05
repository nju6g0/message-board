#!/bin/bash

# 用户tokens
declare -A tokens=(
  ["風間徹"]="eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJ1c2VySWQiOiJkNzIwY2YwNC1mYmJkLTQxZDAtODQyNS0wOTNjMmFiODAzN2MiLCJpYXQiOjE3NzI2OTEzNjQsImV4cCI6MTc3MzI5NjE2NH0.ERIF9nBk_zaCEw_fjeAzTpHZYRuDkT1Nf29UZINnTvY"
  ["阿呆同學"]="eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJ1c2VySWQiOiJjYzAxYWZmMS1iMWZlLTRkZGYtOTU3Ny05NGQwYjkxMmE2ZWYiLCJpYXQiOjE3NzI2OTEzODEsImV4cCI6MTc3MzI5NjE4MX0.6ooDmfk0VMyooWKpj7yx4UQJ3xJO6cik30SrA4qlIXw"
  ["櫻田妮妮"]="eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJ1c2VySWQiOiI0NzdlNDhjNC1hN2UzLTQwY2YtOTEzMS1iZTBkNjY1OTYwN2MiLCJpYXQiOjE3NzI2OTEzOTAsImV4cCI6MTc3MzI5NjE5MH0.PmN_Lx9HG5CBINQH4rO-wvk2jJtatYETvQSIWFcDZxc"
  ["野原新之助"]="eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJ1c2VySWQiOiJmYWVlMDJiZC05ZmE4LTQ2NTItOTQxNy02Mzc4OWE1ZGIyYTciLCJpYXQiOjE3NzI2OTEzOTcsImV4cCI6MTc3MzI5NjE5N30.hab2tsHyoBl13X2SrMSb04qtd0AIyzT8VVbmGhtvg2I"
  ["正男同學"]="eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJ1c2VySWQiOiI2NDAwMWQ2NS04MjE3LTQwNGUtYmY2YS01YzMzMDY2M2NmNDMiLCJpYXQiOjE3NzI2OTE0MDYsImV4cCI6MTc3MzI5NjIwNn0.-Kca4iTgyvitZ3V2wPfZzMCcHNON_zabISBYaCKeDMM"
)

# 留言内容数组
messages=(
  "櫻田妮妮:今天買了新的髮飾，超級可愛的！💕"
  "野原新之助:動感超人最新一集超棒的！大家看了嗎？"
  "正男同學:最近在練習畫畫，希望能畫得更好..."
  "風間徹:推薦大家一本很棒的書《小王子》"
  "阿呆同學:剛才看到一隻超可愛的小狗！"
  "櫻田妮妮:媽媽做的便當好好吃～想跟大家分享"
  "野原新之助:今天和小白玩了一整天，好開心！"
  "正男同學:有人想一起去圖書館讀書嗎？"
  "風間徹:學會了彈鋼琴的新曲子，很有成就感"
  "阿呆同學:今天的數學考試...希望能及格 😅"
  "櫻田妮妮:跟朋友們一起去逛街，買了好多東西"
  "野原新之助:幼稚園的老師說我今天表現很棒！"
  "正男同學:最近在看一部很有趣的動畫"
  "風間徹:參加了繪畫比賽，得到了第三名"
  "阿呆同學:發現了一家超好吃的冰淇淋店"
  "櫻田妮妮:今天的天氣真好，適合出去玩"
  "野原新之助:媽媽說要帶我去遊樂園，好期待！"
  "正男同學:完成了老師交代的作業，鬆了一口氣"
  "風間徹:學習了新的英文單字，很有用"
  "阿呆同學:今天幫媽媽做家事，得到了讚美"
  "櫻田妮妮:和姊姊一起做了蛋糕，第一次成功！"
  "野原新之助:今天遇到了新朋友，很開心"
  "正男同學:看了一部很感人的電影，差點哭了"
  "風間徹:練習小提琴已經一個月了，進步不少"
  "阿呆同學:今天的午餐特別好吃，心情很好"
  "櫻田妮妮:學會了新的舞蹈動作，想表演給大家看"
  "野原新之助:和朋友們一起踢足球，玩得很開心"
  "正男同學:最近在學習新的繪畫技巧"
)

API_URL="http://localhost:3050/api/messages"
count=1

echo "開始創建留言..."

for message in "${messages[@]}"; do
  # 分割用戶名和內容
  IFS=':' read -r username content <<< "$message"
  
  # 獲取對應的token
  token="${tokens[$username]}"
  
  if [ -n "$token" ]; then
    echo "[$count] $username: $content"
    
    # 隨機設置匿名和私密狀態
    anonymous="false"
    private="false"
    if [ $((RANDOM % 10)) -lt 2 ]; then
      anonymous="true"
    fi
    if [ $((RANDOM % 20)) -lt 1 ]; then
      private="true"
    fi
    
    # 發送API請求
    curl -s -X POST "$API_URL" \
      -H "Content-Type: application/json" \
      -H "Authorization: Bearer $token" \
      -d "{\"content\": \"$content\", \"nickname\": \"$username\", \"isAnonymous\": $anonymous, \"isPrivate\": $private}" \
      > /dev/null
    
    if [ $? -eq 0 ]; then
      echo "  ✅ 成功創建"
    else
      echo "  ❌ 創建失败"
    fi
    
    # 添加小延遲
    sleep 0.2
    ((count++))
  else
    echo "❌ 找不到用戶 $username 的token"
  fi
done

echo ""
echo "留言創建完成！總共嘗試創建 $((count-1)) 條留言"
echo "現在可以訪問前端查看：http://localhost:3000/messages"