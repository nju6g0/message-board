import { useCallback } from "react";
import { useAppDispatch, useAppSelector } from "@/lib/store/hooks";
import {
  fetchMessages,
  fetchMessageById,
  createMessage,
  fetchReplies,
  addReply,
  setFilters,
  clearError,
  addOptimisticMessage,
  removeOptimisticMessage,
} from "@/lib/store/slices/messagesSlice";
import {
  selectAllMessages,
  selectCurrentMessage,
  selectMessagesLoading,
  selectMessagesError,
  selectMessagesPagination,
  selectMessagesFilters,
  selectFilteredMessages,
} from "@/lib/store/selectors";
import { useNotifications } from "./useNotifications";
import { MessageFilters, Message } from "@/lib/api";

export const useMessages = () => {
  const dispatch = useAppDispatch();
  const { showSuccess, showError } = useNotifications();

  const messages = useAppSelector(selectAllMessages);
  const filteredMessages = useAppSelector(selectFilteredMessages);
  const currentMessage = useAppSelector(selectCurrentMessage);
  const isLoading = useAppSelector(selectMessagesLoading);
  const error = useAppSelector(selectMessagesError);
  const pagination = useAppSelector(selectMessagesPagination);
  const filters = useAppSelector(selectMessagesFilters);

  const loadMessages = useCallback(
    async (params?: {
      page?: number;
      search?: string;
      author?: string;
      sortBy?: string;
    }) => {
      try {
        // 轉換參數格式以匹配 MessageFilters 介面
        const filters: MessageFilters = {};
        if (params?.page) filters.page = params.page;
        if (params?.search) filters.search = params.search;
        if (params?.author) filters.author = params.author;
        // sortBy 不在後端 API 中支援，暫時移除

        await dispatch(fetchMessages(filters)).unwrap();
      } catch (error) {
        showError("載入留言失敗");
      }
    },
    [dispatch, showError],
  );

  const loadMessageById = useCallback(
    async (messageId: string) => {
      try {
        await dispatch(fetchMessageById(messageId)).unwrap();
      } catch (error) {
        showError("載入留言詳情失敗");
      }
    },
    [dispatch, showError],
  );

  const postMessage = useCallback(
    async (content: string, isAnonymous = true) => {
      // Generate a temporary ID for optimistic update
      const tempId = `temp_${Date.now()}`;
      const optimisticMessage: Message = {
        messageId: tempId,
        content,
        nickname: isAnonymous ? "匿名用戶" : "You", // TODO: 從當前用戶獲得實際 nickname
        isAnonymous,
        createdAt: new Date().toISOString(),
      };

      try {
        // Add optimistic update
        dispatch(addOptimisticMessage(optimisticMessage));

        // Make actual API call
        await dispatch(
          createMessage({
            content,
            nickname: "匿名用戶", // TODO: 從當前用戶獲得實際 nickname
            isAnonymous,
          }),
        ).unwrap();

        // Remove optimistic update on success
        dispatch(removeOptimisticMessage(tempId));

        showSuccess("留言發布成功！");
      } catch (error) {
        // Remove optimistic update on error
        dispatch(removeOptimisticMessage(tempId));
        showError("發布留言失敗，請稍後再試");
        throw error;
      }
    },
    [dispatch, showSuccess, showError],
  );

  // 注意：後端暫不支援更新和刪除留言功能
  /*
  const editMessage = useCallback(
    async (messageId: string, content: string) => {
      try {
        await dispatch(updateMessage({ messageId, content })).unwrap();
        showSuccess("留言更新成功！");
      } catch (error) {
        showError("更新留言失敗");
        throw error;
      }
    },
    [dispatch, showSuccess, showError],
  );

  const removeMessage = useCallback(
    async (messageId: string) => {
      try {
        await dispatch(deleteMessage(messageId)).unwrap();
        showSuccess("留言刪除成功！");
      } catch (error) {
        showError("刪除留言失敗");
        throw error;
      }
    },
    [dispatch, showSuccess, showError],
  );
  */

  const loadReplies = useCallback(
    async (messageId: string) => {
      try {
        await dispatch(fetchReplies(messageId)).unwrap();
      } catch (error) {
        showError("載入回覆失敗");
      }
    },
    [dispatch, showError],
  );

  const replyToMessage = useCallback(
    async (messageId: string, content: string, isAnonymous = true) => {
      try {
        await dispatch(
          addReply({
            messageId,
            content,
            nickname: "匿名用戶", // TODO: 從當前用戶獲得實際 nickname
            isAnonymous,
          }),
        ).unwrap();
        showSuccess("回覆發布成功！");
      } catch (error) {
        showError("發布回覆失敗");
        throw error;
      }
    },
    [dispatch, showSuccess, showError],
  );

  const updateFilters = useCallback(
    (newFilters: Partial<typeof filters>) => {
      dispatch(setFilters(newFilters));
    },
    [dispatch, filters],
  );

  const clearMessagesError = useCallback(() => {
    dispatch(clearError());
  }, [dispatch]);

  const refreshMessages = useCallback(() => {
    loadMessages({ page: pagination.page, ...filters });
  }, [loadMessages, pagination.page, filters]);

  return {
    // State
    messages,
    filteredMessages,
    currentMessage,
    isLoading,
    error,
    pagination,
    filters,

    // Actions
    loadMessages,
    loadMessageById,
    loadReplies,
    postMessage,
    replyToMessage,
    updateFilters,
    clearMessagesError,
    refreshMessages,
  };
};
