// API exports
export { apiClient, apiRequest, ApiError } from "./config";
export { authApi } from "./auth";
export { messagesApi } from "./messages";
// export { bookmarksApi } from "./bookmarks"; // 暫時註解，稍後實作

export type { LoginCredentials, RegisterData, AuthResponse } from "./auth";

export type {
  Message,
  Reply,
  MessagesResponse,
  MessageFilters,
  CreateMessageData,
  AddReplyData,
} from "./messages";

// export type { Bookmark, BookmarksResponse } from "./bookmarks"; // 暫時註解，稍後實作
