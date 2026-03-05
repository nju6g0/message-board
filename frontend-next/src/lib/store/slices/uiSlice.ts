import { createSlice, PayloadAction } from "@reduxjs/toolkit";

interface Notification {
  id: string;
  type: "success" | "error" | "warning" | "info";
  message: string;
  duration?: number;
}

interface Modal {
  type: "confirm" | "create-message" | "edit-message" | "profile" | null;
  isOpen: boolean;
  data?: any;
}

interface UIState {
  theme: "light" | "dark";
  sidebarOpen: boolean;
  notifications: Notification[];
  modal: Modal;
  globalLoading: boolean;
  pageLoading: boolean;
}

const initialState: UIState = {
  theme: "light",
  sidebarOpen: false,
  notifications: [],
  modal: {
    type: null,
    isOpen: false,
  },
  globalLoading: false,
  pageLoading: false,
};

const uiSlice = createSlice({
  name: "ui",
  initialState,
  reducers: {
    setTheme: (state, action: PayloadAction<"light" | "dark">) => {
      state.theme = action.payload;
    },
    toggleSidebar: (state) => {
      state.sidebarOpen = !state.sidebarOpen;
    },
    setSidebarOpen: (state, action: PayloadAction<boolean>) => {
      state.sidebarOpen = action.payload;
    },
    addNotification: (
      state,
      action: PayloadAction<Omit<Notification, "id">>,
    ) => {
      const notification: Notification = {
        ...action.payload,
        id: Date.now().toString(),
      };
      state.notifications.push(notification);
    },
    removeNotification: (state, action: PayloadAction<string>) => {
      state.notifications = state.notifications.filter(
        (notification) => notification.id !== action.payload,
      );
    },
    clearNotifications: (state) => {
      state.notifications = [];
    },
    openModal: (
      state,
      action: PayloadAction<{ type: Modal["type"]; data?: any }>,
    ) => {
      state.modal = {
        type: action.payload.type,
        isOpen: true,
        data: action.payload.data,
      };
    },
    closeModal: (state) => {
      state.modal = {
        type: null,
        isOpen: false,
        data: undefined,
      };
    },
    setGlobalLoading: (state, action: PayloadAction<boolean>) => {
      state.globalLoading = action.payload;
    },
    setPageLoading: (state, action: PayloadAction<boolean>) => {
      state.pageLoading = action.payload;
    },
  },
});

export const {
  setTheme,
  toggleSidebar,
  setSidebarOpen,
  addNotification,
  removeNotification,
  clearNotifications,
  openModal,
  closeModal,
  setGlobalLoading,
  setPageLoading,
} = uiSlice.actions;

export default uiSlice.reducer;
