import { createSlice, createAsyncThunk, PayloadAction } from "@reduxjs/toolkit";
import {
  messagesApi,
  MessageFilters,
  CreateMessageData,
  Message,
  Reply,
} from "@/lib/api";

interface MessagesState {
  messages: Message[];
  currentMessage: Message | null;
  replies: Reply[];
  isLoading: boolean;
  error: string | null;
  pagination: {
    page: number;
    totalPages: number;
    totalItems: number;
    hasNext: boolean;
    hasPrev: boolean;
  };
  filters: {
    search?: string;
    author?: string;
    sortBy: "newest" | "oldest";
  };
}

const initialState: MessagesState = {
  messages: [],
  currentMessage: null,
  replies: [],
  isLoading: false,
  error: null,
  pagination: {
    page: 1,
    totalPages: 1,
    totalItems: 0,
    hasNext: false,
    hasPrev: false,
  },
  filters: {
    sortBy: "newest",
  },
};

// Async thunks for message operations
export const fetchMessages = createAsyncThunk(
  "messages/fetchMessages",
  async (params: MessageFilters = {}, { rejectWithValue }) => {
    try {
      const data = await messagesApi.getMessages(params);
      return data;
    } catch (error) {
      return rejectWithValue(
        error instanceof Error ? error.message : "Failed to fetch messages",
      );
    }
  },
);

export const fetchMessageById = createAsyncThunk(
  "messages/fetchMessageById",
  async (messageId: string, { rejectWithValue }) => {
    try {
      const data = await messagesApi.getMessageById(messageId);
      return data;
    } catch (error) {
      return rejectWithValue(
        error instanceof Error ? error.message : "Failed to fetch message",
      );
    }
  },
);

export const createMessage = createAsyncThunk(
  "messages/createMessage",
  async (messageData: CreateMessageData, { rejectWithValue }) => {
    try {
      const data = await messagesApi.createMessage(messageData);
      return data;
    } catch (error) {
      return rejectWithValue(
        error instanceof Error ? error.message : "Failed to create message",
      );
    }
  },
);

// 注意：後端暫不支援更新和刪除訊息功能
/*
export const updateMessage = createAsyncThunk(
  "messages/updateMessage",
  async (
    { messageId, content }: { messageId: string; content: string },
    { rejectWithValue },
  ) => {
    try {
      const data = await messagesApi.updateMessage(messageId, { content });
      return data;
    } catch (error) {
      return rejectWithValue(
        error instanceof Error ? error.message : "Failed to update message",
      );
    }
  },
);

export const deleteMessage = createAsyncThunk(
  "messages/deleteMessage",
  async (messageId: string, { rejectWithValue }) => {
    try {
      await messagesApi.deleteMessage(messageId);
      return messageId;
    } catch (error) {
      return rejectWithValue(
        error instanceof Error ? error.message : "Failed to delete message",
      );
    }
  },
);
*/

export const fetchReplies = createAsyncThunk(
  "messages/fetchReplies",
  async (messageId: string, { rejectWithValue }) => {
    try {
      const replies = await messagesApi.getReplies(messageId);
      return { messageId, replies };
    } catch (error) {
      return rejectWithValue(
        error instanceof Error ? error.message : "Failed to fetch replies",
      );
    }
  },
);

export const addReply = createAsyncThunk(
  "messages/addReply",
  async (
    {
      messageId,
      content,
      nickname,
      isAnonymous = true,
    }: {
      messageId: string;
      content: string;
      nickname: string;
      isAnonymous?: boolean;
    },
    { rejectWithValue },
  ) => {
    try {
      const reply = await messagesApi.addReply(messageId, {
        content,
        nickname,
        isAnonymous,
      });
      return { messageId, reply };
    } catch (error) {
      return rejectWithValue(
        error instanceof Error ? error.message : "Failed to add reply",
      );
    }
  },
);

const messagesSlice = createSlice({
  name: "messages",
  initialState,
  reducers: {
    clearError: (state) => {
      state.error = null;
    },
    setFilters: (
      state,
      action: PayloadAction<Partial<MessagesState["filters"]>>,
    ) => {
      state.filters = { ...state.filters, ...action.payload };
    },
    clearMessages: (state) => {
      state.messages = [];
      state.currentMessage = null;
      state.replies = [];
    },
    addOptimisticMessage: (state, action: PayloadAction<Message>) => {
      state.messages.unshift(action.payload);
    },
    removeOptimisticMessage: (state, action: PayloadAction<string>) => {
      state.messages = state.messages.filter(
        (m) => m.messageId !== action.payload,
      );
    },
  },
  extraReducers: (builder) => {
    // Fetch messages
    builder
      .addCase(fetchMessages.pending, (state) => {
        state.isLoading = true;
        state.error = null;
      })
      .addCase(fetchMessages.fulfilled, (state, action) => {
        state.isLoading = false;
        state.messages = action.payload.messages;

        // 映射後端 pagination 格式到前端格式
        const paginationData = action.payload.pagination;
        state.pagination = {
          page: paginationData.currentPage,
          totalPages: paginationData.totalPages,
          totalItems: paginationData.totalCount,
          hasNext: paginationData.currentPage < paginationData.totalPages,
          hasPrev: paginationData.currentPage > 1,
        };

        state.error = null;
      })
      .addCase(fetchMessages.rejected, (state, action) => {
        state.isLoading = false;
        state.error = action.payload as string;
      });

    // Fetch message by ID
    builder
      .addCase(fetchMessageById.pending, (state) => {
        state.isLoading = true;
        state.error = null;
      })
      .addCase(fetchMessageById.fulfilled, (state, action) => {
        state.isLoading = false;
        state.currentMessage = action.payload;
        state.error = null;
      })
      .addCase(fetchMessageById.rejected, (state, action) => {
        state.isLoading = false;
        state.error = action.payload as string;
      });

    // Create message
    builder
      .addCase(createMessage.pending, (state) => {
        state.isLoading = true;
        state.error = null;
      })
      .addCase(createMessage.fulfilled, (state, action) => {
        state.isLoading = false;
        state.messages.unshift(action.payload);
        state.error = null;
      })
      .addCase(createMessage.rejected, (state, action) => {
        state.isLoading = false;
        state.error = action.payload as string;
      });

    // Update message - 後端暫不支援此功能，已註解
    /*
    builder
      .addCase(updateMessage.pending, (state) => {
        state.isLoading = true;
        state.error = null;
      })
      .addCase(updateMessage.fulfilled, (state, action) => {
        state.isLoading = false;
        const index = state.messages.findIndex(
          (m) => m.messageId === action.payload.messageId,
        );
        if (index !== -1) {
          state.messages[index] = action.payload;
        }
        if (state.currentMessage?.messageId === action.payload.messageId) {
          state.currentMessage = action.payload;
        }
        state.error = null;
      })
      .addCase(updateMessage.rejected, (state, action) => {
        state.isLoading = false;
        state.error = action.payload as string;
      });
    */

    // Delete message - 後端暫不支援此功能，已註解
    /*
    builder
      .addCase(deleteMessage.pending, (state) => {
        state.isLoading = true;
        state.error = null;
      })
      .addCase(deleteMessage.fulfilled, (state, action) => {
        state.isLoading = false;
        state.messages = state.messages.filter((m) => m.messageId !== action.payload);
        if (state.currentMessage?.messageId === action.payload) {
          state.currentMessage = null;
        }
        state.error = null;
      })
      .addCase(deleteMessage.rejected, (state, action) => {
        state.isLoading = false;
        state.error = action.payload as string;
      });
    */

    // Fetch replies
    builder
      .addCase(fetchReplies.pending, (state) => {
        state.error = null;
      })
      .addCase(fetchReplies.fulfilled, (state, action) => {
        state.replies = action.payload.replies;
        state.error = null;
      })
      .addCase(fetchReplies.rejected, (state, action) => {
        state.error = action.payload as string;
      });

    // Add reply
    builder
      .addCase(addReply.pending, (state) => {
        state.error = null;
      })
      .addCase(addReply.fulfilled, (state, action) => {
        const { reply } = action.payload;
        state.replies.push(reply);
        state.error = null;
      })
      .addCase(addReply.rejected, (state, action) => {
        state.error = action.payload as string;
      });
  },
});

export const {
  clearError,
  setFilters,
  clearMessages,
  addOptimisticMessage,
  removeOptimisticMessage,
} = messagesSlice.actions;

export default messagesSlice.reducer;
