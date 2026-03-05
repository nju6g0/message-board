import { apiRequest } from "./config";

// 根據後端 API 文檔的接口定義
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

export interface MessagesResponse {
  messages: Message[];
  pagination: {
    currentPage: number;
    totalPages: number;
    totalCount: number;
    limit: number;
  };
}

export interface MessageFilters {
  page?: number;
  limit?: number;
  includeReplies?: boolean;
  search?: string;
  author?: string;
}

export interface CreateMessageData {
  content: string;
  nickname: string;
  isAnonymous?: boolean;
}

export interface AddReplyData {
  content: string;
  nickname: string;
  isAnonymous?: boolean;
}

export const messagesApi = {
  // Get messages list
  getMessages: async (
    filters: MessageFilters = {},
  ): Promise<MessagesResponse> => {
    const params = new URLSearchParams();

    if (filters.page) params.append("page", filters.page.toString());
    if (filters.limit) params.append("limit", filters.limit.toString());
    if (filters.includeReplies !== undefined) {
      params.append("includeReplies", filters.includeReplies.toString());
    }

    const query = params.toString();
    const url = query ? `/messages?${query}` : "/messages";

    return apiRequest<MessagesResponse>({
      method: "GET",
      url: url,
    });
  },

  // Get related messages (messages related to the authenticated user)
  getRelatedMessages: async (
    filters: { page?: number; limit?: number } = {},
  ): Promise<MessagesResponse> => {
    const params = new URLSearchParams();

    if (filters.page) params.append("page", filters.page.toString());
    if (filters.limit) params.append("limit", filters.limit.toString());

    const query = params.toString();
    const url = query ? `/messages/related?${query}` : "/messages/related";

    return apiRequest<MessagesResponse>({
      method: "GET",
      url: url,
    });
  },

  // Get single message
  getMessageById: async (messageId: string): Promise<Message> => {
    return apiRequest<Message>({
      method: "GET",
      url: `/messages/${messageId}`,
    });
  },

  // Create new message
  createMessage: async (data: CreateMessageData): Promise<Message> => {
    return apiRequest<Message>({
      method: "POST",
      url: "/messages",
      data,
    });
  },

  // Get replies for a message
  getReplies: async (messageId: string): Promise<{ replies: Reply[] }> => {
    return apiRequest<{ replies: Reply[] }>({
      method: "GET",
      url: `/messages/${messageId}/replies`,
    });
  },

  // Add reply to a message
  addReply: async (messageId: string, data: AddReplyData): Promise<Reply> => {
    return apiRequest<Reply>({
      method: "POST",
      url: `/messages/${messageId}/replies`,
      data,
    });
  },
};
