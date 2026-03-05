import { createSelector } from "@reduxjs/toolkit";
import { RootState } from "./index";

// Auth selectors
export const selectAuth = (state: RootState) => state.auth;
export const selectCurrentUser = (state: RootState) => state.auth.user;
export const selectIsAuthenticated = (state: RootState) =>
  state.auth.isAuthenticated;
export const selectAuthLoading = (state: RootState) => state.auth.isLoading;
export const selectAuthError = (state: RootState) => state.auth.error;
export const selectAuthToken = (state: RootState) => state.auth.token;

// Messages selectors
export const selectMessages = (state: RootState) => state.messages;
export const selectAllMessages = (state: RootState) => state.messages.messages;
export const selectCurrentMessage = (state: RootState) =>
  state.messages.currentMessage;
export const selectReplies = (state: RootState) => state.messages.replies;
export const selectMessagesLoading = (state: RootState) =>
  state.messages.isLoading;
export const selectMessagesError = (state: RootState) => state.messages.error;
export const selectMessagesPagination = (state: RootState) =>
  state.messages.pagination;
export const selectMessagesFilters = (state: RootState) =>
  state.messages.filters;

// UI selectors
export const selectUI = (state: RootState) => state.ui;
export const selectNotifications = (state: RootState) => state.ui.notifications;

// Complex selectors with memoization
export const selectFilteredMessages = createSelector(
  [selectAllMessages, selectMessagesFilters],
  (messages, filters) => {
    let filtered = [...messages];

    // Search filter
    if (filters.search && filters.search.trim() !== "") {
      const searchTerm = filters.search.toLowerCase();
      filtered = filtered.filter((message) =>
        message.content.toLowerCase().includes(searchTerm),
      );
    }

    // Author filter
    if (filters.author && filters.author.trim() !== "") {
      filtered = filtered.filter(
        (message) =>
          message.author === filters.author ||
          (message.isAnonymous && filters.author === "anonymous"),
      );
    }

    // Sort filter
    switch (filters.sortBy) {
      case "newest":
        filtered.sort(
          (a, b) =>
            new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime(),
        );
        break;
      case "oldest":
        filtered.sort(
          (a, b) =>
            new Date(a.createdAt).getTime() - new Date(b.createdAt).getTime(),
        );
        break;
      default:
        break;
    }

    return filtered;
  },
);

// Get message by ID selector
export const selectMessageById = (messageId: string) =>
  createSelector([selectAllMessages], (messages) =>
    messages.find((message) => message.messageId === messageId),
  );

// Has any notifications
export const selectHasNotifications = createSelector(
  [selectNotifications],
  (notifications) => notifications.length > 0,
);

// Latest notification
export const selectLatestNotification = createSelector(
  [selectNotifications],
  (notifications) => notifications[notifications.length - 1],
);
