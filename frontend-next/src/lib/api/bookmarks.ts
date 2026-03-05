import { apiRequest } from "./config";
import { Message } from "./messages";

export interface Bookmark {
  bookmarkId: string;
  userId: string;
  messageId: string;
  createdAt: string;
  message?: Message;
}

export interface BookmarksResponse {
  bookmarks: Bookmark[];
  pagination: {
    currentPage: number;
    totalPages: number;
    totalCount: number;
    limit: number;
  };
}

export const bookmarksApi = {
  // Add bookmark
  addBookmark: async (messageId: string): Promise<Bookmark> => {
    return apiRequest<Bookmark>({
      method: "POST",
      url: `/bookmarks/${messageId}`,
    });
  },

  // Remove bookmark
  removeBookmark: async (messageId: string): Promise<void> => {
    return apiRequest<void>({
      method: "DELETE",
      url: `/bookmarks/${messageId}`,
    });
  },

  // Get bookmarks list
  getBookmarks: async (
    filters: { page?: number; limit?: number } = {},
  ): Promise<BookmarksResponse> => {
    const params = new URLSearchParams();

    if (filters.page) params.append("page", filters.page.toString());
    if (filters.limit) params.append("limit", filters.limit.toString());

    const query = params.toString();
    const url = query ? `/bookmarks?${query}` : "/bookmarks";

    return apiRequest<BookmarksResponse>({
      method: "GET",
      url,
    });
  },
};
