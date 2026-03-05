// 根據後端 API 調整後的介面定義

export interface Message {
  messageId: string;
  userId?: string | null;
  parentId?: string | null;
  taggedUserId?: string | null;
  content: string;
  nickname: string;
  isAnonymous: boolean;
  isPrivate: boolean;
  createdAt: string;
  updatedAt: string;
  replyCount?: number;
  isBookmarked?: boolean;
  replies?: Reply[];
}

export interface Reply {
  replyId?: string;
  messageId: string;
  userId?: string | null;
  taggedUserId?: string | null;
  content: string;
  nickname: string;
  isAnonymous: boolean;
  createdAt: string;
  updatedAt?: string;
}

export interface User {
  userId: string;
  username: string;
}

export interface Bookmark {
  bookmarkId: string;
  userId: string;
  messageId: string;
  createdAt: string;
}

// API 回應格式
export interface AuthResponse {
  userId: string;
  username: string;
  token: string;
}

export interface MessagesListResponse {
  messages: Message[];
  pagination: {
    page: number;
    totalPages: number;
    totalItems: number;
    hasNext: boolean;
    hasPrev: boolean;
  };
}

export interface ErrorResponse {
  error: string;
  message?: string;
}
