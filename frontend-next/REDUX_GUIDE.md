# Redux Toolkit 使用指南

本專案已整合 Redux Toolkit 作為狀態管理工具，並使用 Axios 進行 API 呼叫，以下是使用說明。

## 架構概覽

### 資料夾結構

```
src/
├── lib/
│   ├── api/
│   │   ├── config.ts             # Axios 基礎配置
│   │   ├── auth.ts               # 認證相關 API
│   │   ├── messages.ts           # 留言相關 API
│   │   └── index.ts              # API 匯出
│   ├── store/
│   │   ├── index.ts              # Store 配置
│   │   ├── hooks.ts              # 型別安全的 hooks
│   │   ├── slices/
│   │   │   ├── authSlice.ts      # 認證相關狀態
│   │   │   ├── messagesSlice.ts  # 留言相關狀態
│   │   │   └── uiSlice.ts        # UI 相關狀態
│   │   └── selectors/
│   │       └── index.ts          # Reselect selectors
│   ├── hooks/
│   │   ├── useAuth.ts            # 認證 hook
│   │   ├── useMessages.ts        # 留言 hook
│   │   ├── useNotifications.ts   # 通知 hook
│   │   └── index.ts
│   └── ReduxProvider.tsx         # Redux Provider 元件
```

## API 服務架構

### Axios 配置

```typescript
import { apiClient, apiRequest, authApi, messagesApi } from "@/lib/api";

// 基礎 axios 實例已預先配置：
// - baseURL: '/api'
// - 自動添加 Authorization header
// - Cookie 支援
// - 錯誤攔截器
// - 401 狀態自動登出
```

### API 服務使用

```typescript
// 認證 API
await authApi.login({ email, password });
await authApi.register({ name, email, password });
await authApi.logout();
await authApi.getCurrentUser();
await authApi.updateProfile(userData);

// 留言 API
await messagesApi.getMessages({ page: 1, search: "keyword" });
await messagesApi.createMessage({ content: "Hello" });
await messagesApi.updateMessage(messageId, { content: "Updated" });
await messagesApi.deleteMessage(messageId);
await messagesApi.addReply(messageId, { content: "Reply" });
```

## 基本使用

### 1. 在組件中使用 Redux State

```tsx
import { useAppSelector, useAppDispatch } from "@/lib/store/hooks";
import {
  selectCurrentUser,
  selectIsAuthenticated,
} from "@/lib/store/selectors";

const MyComponent = () => {
  // 使用 typed selectors
  const user = useAppSelector(selectCurrentUser);
  const isAuthenticated = useAppSelector(selectIsAuthenticated);

  // 使用 typed dispatch
  const dispatch = useAppDispatch();

  return (
    <div>
      {isAuthenticated ? (
        <span>歡迎，{user?.name}！</span>
      ) : (
        <span>請先登入</span>
      )}
    </div>
  );
};
```

### 2. 使用自定義 Hooks

#### 認證相關

```tsx
import { useAuth } from '@/lib/hooks';

const LoginForm = () => {
  const { user, isAuthenticated, isLoading, login, register, logout } = useAuth();

  const handleLogin = async (email: string, password: string) => {
    try {
      await login(email, password);
      // 成功後的處理
    } catch (error) {
      // 錯誤處理
    }
  };

  return (
    // 表單 JSX
  );
};
```

#### 留言相關

```tsx
import { useMessages } from '@/lib/hooks';

const MessagesList = () => {
  const {
    messages,
    isLoading,
    postMessage,
    editMessage,
    removeMessage,
    loadMessages
  } = useMessages();

  const handleCreateMessage = async (content: string) => {
    try {
      await postMessage(content);
      // 成功後的處理
    } catch (error) {
      // 錯誤處理
    }
  };

  return (
    // 留言列表 JSX
  );
};
```

#### 通知系統

```tsx
import { useNotifications } from '@/lib/hooks';

const SomeComponent = () => {
  const { showSuccess, showError, showWarning, showInfo } = useNotifications();

  const handleAction = async () => {
    try {
      // 執行某些操作
      showSuccess('操作成功！');
    } catch (error) {
      showError('操作失敗，請稍後再試');
    }
  };

  return (
    // 組件 JSX
  );
};
```

## State 結構

### Auth State

```typescript
interface AuthState {
  user: User | null; // 當前用戶
  isAuthenticated: boolean; // 認證狀態
  isLoading: boolean; // 載入狀態
  error: string | null; // 錯誤訊息
  token: string | null; // 認證 token
}
```

### Messages State

```typescript
interface MessagesState {
  messages: Message[]; // 留言列表
  currentMessage: Message | null; // 當前查看的留言
  isLoading: boolean; // 載入狀態
  error: string | null; // 錯誤訊息
  pagination: {
    // 分頁資訊
    page: number;
    totalPages: number;
    totalItems: number;
    hasNext: boolean;
    hasPrev: boolean;
  };
  filters: {
    // 過濾條件
    search?: string;
    author?: string;
    sortBy: "newest" | "oldest" | "popular";
  };
}
```

### UI State

```typescript
interface UIState {
  theme: "light" | "dark"; // 主題
  sidebarOpen: boolean; // 側邊欄狀態
  notifications: Notification[]; // 通知列表
  modal: Modal; // 模態框狀態
  globalLoading: boolean; // 全域載入狀態
  pageLoading: boolean; // 頁面載入狀態
}
```

## 進階功能

### 1. Optimistic Updates

留言功能包含樂觀更新，在 API 回應前先更新 UI：

```tsx
const postMessage = async (content: string) => {
  // 立即顯示新留言
  dispatch(addOptimisticMessage(optimisticMessage));

  try {
    // 發送 API 請求
    await dispatch(createMessage({ content })).unwrap();
    // 移除樂觀更新
    dispatch(removeOptimisticMessage(tempId));
  } catch (error) {
    // 錯誤時移除樂觀更新
    dispatch(removeOptimisticMessage(tempId));
  }
};
```

### 2. Selectors 與快取

使用 Reselect 進行高效的狀態選擇和計算：

```tsx
// 帶篩選的留言列表
const filteredMessages = useAppSelector(selectFilteredMessages);

// 當前用戶的留言
const userMessages = useAppSelector(selectUserMessages);

// 根據 ID 查找留言
const message = useAppSelector((state) => selectMessageById(state, messageId));
```

### 3. 錯誤處理

所有 async thunks 都包含錯誤處理，會自動顯示通知：

```tsx
const { error } = useMessages();

// 錯誤會自動顯示為通知
// 也可以在組件中檢查特定錯誤
{
  error && <div className="error-message">{error}</div>;
}
```

## 最佳實踐

1. **使用 typed hooks**: 總是使用 `useAppSelector` 和 `useAppDispatch`
2. **使用自定義 hooks**: 優先使用 `useAuth`、`useMessages` 等封裝好的 hooks
3. **錯誤處理**: 利用內建的錯誤處理和通知系統
4. **Optimistic updates**: 對於用戶互動頻繁的操作使用樂觀更新
5. **選擇器複用**: 使用 selectors 目錄中預定義的選擇器
6. **狀態正規化**: 保持狀態結構扁平和正規化

## API 整合

所有 API 調用都透過 Axios 和 Redux Toolkit 的 `createAsyncThunk` 處理：

### API Service 結構

```typescript
// 使用 API Service 而不是直接的 fetch
export const loginUser = createAsyncThunk(
  "auth/loginUser",
  async (credentials: LoginCredentials, { rejectWithValue }) => {
    try {
      const data = await authApi.login(credentials);

      // 自動儲存 token
      if (data.token) {
        localStorage.setItem("authToken", data.token);
      }

      return data;
    } catch (error) {
      return rejectWithValue(
        error instanceof Error ? error.message : "Login failed",
      );
    }
  },
);
```

### 錯誤處理

```typescript
// API 錯誤會自動轉換為標準格式
try {
  const response = await authApi.login(credentials);
} catch (error) {
  // error.message 包含用戶友好的錯誤訊息
  // 401 錯誤會自動清除 token 並導向登入頁
}
```

### Token 管理

```typescript
// Token 自動管理
// - 登入成功後自動儲存到 localStorage
// - 每個請求自動添加到 Authorization header
// - 401 錯誤自動清除 token
// - 登出時自動清除 token
```

## 進階 API 功能

### 自訂請求

```typescript
import { apiRequest } from "@/lib/api";

// 使用通用的 API 請求函式
const customData = await apiRequest({
  method: "GET",
  url: "/custom-endpoint",
  params: { id: "123" },
});
```

### 錯誤攔截

```typescript
// 全域錯誤處理已設定
// - 網路錯誤自動重試
// - 401 錯誤自動導向登入
// - 統一錯誤格式
```

這樣的設計確保了：

- 自動的載入狀態管理
- 一致的錯誤處理
- 型別安全
- 良好的開發體驗
