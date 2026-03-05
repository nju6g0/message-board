# 需求文件：留言板系統

## 簡介

本系統為一個支援匿名與實名留言的留言板系統，提供使用者無需登入即可留言的功能，同時也支援註冊使用者進行更進階的操作，如私人留言、收藏留言等。系統包含完整的後端 API、資料庫設計、AWS 部署架構，並提供前端可直接整合的 API 規格。

## 術語表

- **System**: 留言板系統的後端服務
- **User**: 使用留言板的人員（可能是匿名或已註冊）
- **Anonymous_User**: 未登入的使用者
- **Registered_User**: 已註冊並登入的使用者
- **Message**: 留言內容，包含暱稱、內容、建立時間等資訊
- **Reply**: 對留言的回覆
- **API**: 提供給前端使用的 RESTful API 介面
- **Rate_Limiter**: 防止短時間大量重複留言的機制
- **Authentication_Service**: 處理使用者註冊、登入、JWT 驗證的服務

## 需求

### 需求 1：匿名留言功能

**使用者故事：** 作為一個訪客，我希望不需要登入就能發表留言，以便快速分享我的想法。

#### 驗收標準

1. WHEN Anonymous_User 提交留言時，THE System SHALL 建立一則新留言並儲存至資料庫
2. WHEN 建立匿名留言時，THE System SHALL 記錄暱稱、留言內容、建立時間
3. WHEN 匿名留言建立成功時，THE System SHALL 回傳包含留言 ID 和建立時間的回應
4. THE System SHALL 將匿名留言的可見性設定為公開

### 需求 2：使用者註冊與登入

**使用者故事：** 作為一個使用者，我希望能夠註冊並登入系統，以便使用更多進階功能。

#### 驗收標準

1. WHEN User 提交註冊資訊時，THE Authentication_Service SHALL 驗證資料格式的有效性
2. WHEN 註冊資訊有效時，THE Authentication_Service SHALL 建立新的使用者帳號並加密儲存密碼
3. WHEN User 提交登入憑證時，THE Authentication_Service SHALL 驗證帳號密碼的正確性
4. WHEN 登入憑證正確時，THE Authentication_Service SHALL 產生並回傳 JWT token
5. WHEN User 提供有效的 JWT token 時，THE System SHALL 識別該使用者的身份

### 需求 3：實名與匿名留言選擇

**使用者故事：** 作為一個已登入的使用者，我希望能選擇以實名或匿名方式留言，以便在不同情境下保護我的隱私。

#### 驗收標準

1. WHEN Registered_User 建立留言時，THE System SHALL 允許使用者選擇實名或匿名模式
2. WHEN 使用者選擇實名模式時，THE System SHALL 使用使用者的註冊名稱作為留言暱稱
3. WHEN 使用者選擇匿名模式時，THE System SHALL 使用使用者提供的暱稱作為留言暱稱
4. THE System SHALL 在資料庫中記錄留言的實際建立者（無論顯示為實名或匿名）

### 需求 4：私人與公開留言

**使用者故事：** 作為一個已登入的使用者，我希望能設定留言為私人或公開，以便控制誰可以看到我的留言。

#### 驗收標準

1. WHEN Registered_User 建立留言時，THE System SHALL 允許使用者選擇私人或公開模式
2. WHEN 留言設定為私人時，THE System SHALL 僅允許留言建立者查看該留言
3. WHEN 留言設定為公開時，THE System SHALL 允許所有使用者查看該留言
4. WHEN Anonymous_User 查詢留言列表時，THE System SHALL 僅回傳公開留言
5. WHEN Registered_User 查詢留言列表時，THE System SHALL 回傳公開留言以及該使用者建立的私人留言

### 需求 5：留言收藏功能

**使用者故事：** 作為一個已登入的使用者，我希望能收藏喜歡的留言，以便日後快速找到它們。

#### 驗收標準

1. WHEN Registered_User 對留言執行收藏操作時，THE System SHALL 建立使用者與留言之間的收藏關聯
2. WHEN Registered_User 對已收藏的留言執行取消收藏操作時，THE System SHALL 移除該收藏關聯
3. WHEN Registered_User 查詢收藏列表時，THE System SHALL 回傳該使用者所有已收藏的留言
4. WHEN 留言被刪除時，THE System SHALL 自動移除所有相關的收藏關聯

### 需求 6：查詢與我有關的留言

**使用者故事：** 作為一個已登入的使用者，我希望能查詢與我有關的留言，以便追蹤他人對我留言的回覆。

#### 驗收標準

1. WHEN Registered_User 查詢與我有關的留言時，THE System SHALL 回傳該使用者建立的所有留言
2. WHEN Registered_User 查詢與我有關的留言時，THE System SHALL 回傳所有回覆該使用者留言的回覆
3. WHEN Registered_User 查詢與我有關的留言時，THE System SHALL 回傳所有標記（tag）該使用者的回覆
4. THE System SHALL 依建立時間由新到舊排序與我有關的留言

### 需求 7：留言資料結構

**使用者故事：** 作為一個系統使用者，我希望每則留言都包含完整的資訊，以便了解留言的內容和脈絡。

#### 驗收標準

1. THE System SHALL 為每則留言儲存唯一識別碼（ID）
2. THE System SHALL 為每則留言儲存暱稱（顯示名稱）
3. THE System SHALL 為每則留言儲存留言內容文字
4. THE System SHALL 為每則留言儲存建立時間戳記
5. THE System SHALL 為每則留言儲存可見性設定（公開或私人）
6. WHERE 留言由 Registered_User 建立，THE System SHALL 儲存建立者的使用者 ID
7. WHERE 留言為回覆，THE System SHALL 儲存父留言的 ID

### 需求 8：留言排序

**使用者故事：** 作為一個使用者，我希望留言依建立時間由新到舊排序，以便優先看到最新的內容。

#### 驗收標準

1. WHEN User 查詢留言列表時，THE System SHALL 依建立時間由新到舊排序所有留言
2. WHEN User 查詢留言的回覆時，THE System SHALL 依建立時間由新到舊排序所有回覆
3. THE System SHALL 在 API 回應中包含留言的建立時間戳記

### 需求 9：留言回覆機制

**使用者故事：** 作為一個使用者，我希望能回覆留言，以便與其他使用者互動交流。

#### 驗收標準

1. WHEN User 回覆一則留言時，THE System SHALL 建立一則新的回覆並關聯至父留言
2. WHEN User 回覆第二層留言時，THE System SHALL 將回覆關聯至第一層留言，並在內容中標記被回覆的使用者
3. WHEN User 查詢留言時，THE System SHALL 回傳該留言的所有第一層回覆
4. THE System SHALL 限制回覆深度最多為一層（第二層回覆以標記方式呈現）
5. WHEN 回覆包含使用者標記時，THE System SHALL 驗證被標記的使用者存在

### 需求 10：防洗版機制

**使用者故事：** 作為系統管理者，我希望防止使用者短時間內大量重複留言，以維護留言板的品質。

#### 驗收標準

1. WHEN User 提交留言時，THE Rate_Limiter SHALL 檢查該使用者在指定時間窗口內的留言次數
2. WHEN 留言次數超過限制時，THE Rate_Limiter SHALL 拒絕該留言請求並回傳錯誤訊息
3. WHEN 留言次數未超過限制時，THE Rate_Limiter SHALL 允許留言請求通過
4. THE Rate_Limiter SHALL 針對匿名使用者使用 IP 位址作為識別依據
5. THE Rate_Limiter SHALL 針對已登入使用者使用使用者 ID 作為識別依據
6. THE System SHALL 設定時間窗口為 1 分鐘，最大留言次數為 5 則

### 需求 11：API 規格提供

**使用者故事：** 作為前端開發者，我希望獲得完整的 API 規格文件，以便快速整合後端服務。

#### 驗收標準

1. THE System SHALL 提供 OpenAPI 3.0 格式的 API 規格文件
2. THE API SHALL 包含所有端點的請求格式、回應格式、錯誤代碼說明
3. THE API SHALL 使用 RESTful 設計原則
4. THE API SHALL 支援 CORS 以允許前端跨域請求
5. THE API SHALL 在需要身份驗證的端點要求 JWT token

### 需求 12：資料庫設計

**使用者故事：** 作為系統架構師，我希望資料庫能有效儲存和查詢留言資料，以確保系統效能。

#### 驗收標準

1. THE System SHALL 使用關聯式資料庫（PostgreSQL）或 NoSQL 資料庫（DynamoDB）
2. THE System SHALL 為使用者資料建立獨立的資料表
3. THE System SHALL 為留言資料建立獨立的資料表
4. THE System SHALL 為收藏關聯建立獨立的資料表
5. THE System SHALL 在常用查詢欄位上建立索引以優化效能
6. THE System SHALL 使用交易機制確保資料一致性

### 需求 13：AWS 部署架構

**使用者故事：** 作為系統管理者，我希望系統部署在 AWS 上，以獲得高可用性和擴展性。

#### 驗收標準

1. THE System SHALL 部署在 AWS Lambda + API Gateway 或 AWS ECS 上
2. THE System SHALL 使用 AWS RDS（PostgreSQL）或 DynamoDB 作為資料庫
3. THE System SHALL 使用環境變數管理敏感設定（如資料庫連線字串、JWT 密鑰）
4. THE System SHALL 提供部署腳本或 Infrastructure as Code（如 CloudFormation、Terraform）
5. THE System SHALL 設定適當的 IAM 角色和權限
6. THE System SHALL 啟用 CloudWatch 日誌記錄以便監控和除錯

### 需求 14：錯誤處理

**使用者故事：** 作為一個使用者，我希望當操作失敗時能收到清楚的錯誤訊息，以便了解問題所在。

#### 驗收標準

1. WHEN API 請求格式錯誤時，THE System SHALL 回傳 400 Bad Request 和詳細錯誤訊息
2. WHEN 使用者未授權存取資源時，THE System SHALL 回傳 401 Unauthorized
3. WHEN 使用者無權限執行操作時，THE System SHALL 回傳 403 Forbidden
4. WHEN 請求的資源不存在時，THE System SHALL 回傳 404 Not Found
5. WHEN 超過速率限制時，THE System SHALL 回傳 429 Too Many Requests
6. WHEN 伺服器發生內部錯誤時，THE System SHALL 回傳 500 Internal Server Error 並記錄錯誤日誌
7. THE System SHALL 在所有錯誤回應中包含錯誤代碼和人類可讀的錯誤訊息

### 需求 15：安全性

**使用者故事：** 作為系統管理者，我希望系統具備基本的安全防護，以保護使用者資料和系統穩定性。

#### 驗收標準

1. THE System SHALL 使用 bcrypt 或類似演算法加密儲存使用者密碼
2. THE System SHALL 使用 HTTPS 加密所有 API 通訊
3. THE System SHALL 驗證所有使用者輸入以防止 SQL Injection 和 XSS 攻擊
4. THE System SHALL 在 JWT token 中設定適當的過期時間
5. THE System SHALL 限制留言內容長度以防止濫用
6. THE System SHALL 在 HTTP 回應中設定適當的安全標頭（如 X-Content-Type-Options、X-Frame-Options）
