import { createSlice, createAsyncThunk, PayloadAction } from "@reduxjs/toolkit";
import { authApi, LoginCredentials, RegisterData } from "@/lib/api";

// 根據後端 API 調整 User 介面
interface User {
  userId: string;
  username: string;
}

interface AuthState {
  user: User | null;
  isAuthenticated: boolean;
  isLoading: boolean;
  error: string | null;
  token: string | null;
}

// 初始化時檢查 localStorage 中的 token
const getInitialAuthState = (): AuthState => {
  if (typeof window === "undefined") {
    return {
      user: null,
      isAuthenticated: false,
      isLoading: false,
      error: null,
      token: null,
    };
  }

  const token = localStorage.getItem("authToken");
  if (token) {
    // 如果有 token，嘗試從 localStorage 恢復用戶信息
    const storedUser = localStorage.getItem("userData");
    if (storedUser) {
      try {
        const user = JSON.parse(storedUser);
        return {
          user,
          isAuthenticated: true,
          isLoading: false,
          error: null,
          token,
        };
      } catch {
        // 如果解析失敗，清除無效數據
        localStorage.removeItem("authToken");
        localStorage.removeItem("userData");
      }
    }
  }

  return {
    user: null,
    isAuthenticated: false,
    isLoading: false,
    error: null,
    token: null,
  };
};

const initialState: AuthState = getInitialAuthState();

// Async thunks for authentication actions
export const loginUser = createAsyncThunk(
  "auth/loginUser",
  async (credentials: LoginCredentials, { rejectWithValue }) => {
    try {
      const data = await authApi.login(credentials);

      // Store token in localStorage for persistence
      if (data.token) {
        localStorage.setItem("authToken", data.token);
        // Also set cookie for server-side rendering
        document.cookie = `token=${data.token}; path=/; max-age=${7 * 24 * 60 * 60}; SameSite=lax`;
      }

      return data;
    } catch (error) {
      return rejectWithValue(
        error instanceof Error ? error.message : "Login failed",
      );
    }
  },
);

export const registerUser = createAsyncThunk(
  "auth/registerUser",
  async (userData: RegisterData, { rejectWithValue }) => {
    try {
      const data = await authApi.register(userData);

      // Store token in localStorage for persistence
      if (data.token) {
        localStorage.setItem("authToken", data.token);
        // Also set cookie for server-side rendering
        document.cookie = `token=${data.token}; path=/; max-age=${7 * 24 * 60 * 60}; SameSite=lax`;
      }

      return data;
    } catch (error) {
      return rejectWithValue(
        error instanceof Error ? error.message : "Registration failed",
      );
    }
  },
);

export const logoutUser = createAsyncThunk(
  "auth/logoutUser",
  async (_, { rejectWithValue }) => {
    try {
      await authApi.logout();

      // Clear token from localStorage and cookie
      localStorage.removeItem("authToken");
      localStorage.removeItem("userData");
      // Clear cookie
      document.cookie = "token=; path=/; expires=Thu, 01 Jan 1970 00:00:01 GMT";

      return true;
    } catch (error) {
      // Even if API call fails, clear local token
      localStorage.removeItem("authToken");
      localStorage.removeItem("userData");
      // Clear cookie
      document.cookie = "token=; path=/; expires=Thu, 01 Jan 1970 00:00:01 GMT";

      return rejectWithValue(
        error instanceof Error ? error.message : "Logout failed",
      );
    }
  },
);

export const checkAuthStatus = createAsyncThunk(
  "auth/checkAuthStatus",
  async (_, { rejectWithValue }) => {
    try {
      const data = await authApi.getCurrentUser();
      return data;
    } catch (error) {
      // If auth check fails, clear token
      localStorage.removeItem("authToken");

      return rejectWithValue(
        error instanceof Error ? error.message : "Not authenticated",
      );
    }
  },
);

// 注意：以下功能後端暫不支援，已註解
/*
export const updateUserProfile = createAsyncThunk(
  "auth/updateUserProfile",
  async (userData: Partial<User>, { rejectWithValue }) => {
    try {
      const data = await authApi.updateProfile(userData);
      return data;
    } catch (error) {
      return rejectWithValue(
        error instanceof Error ? error.message : "Update profile failed",
      );
    }
  },
);

export const changePassword = createAsyncThunk(
  "auth/changePassword",
  async (
    passwordData: { currentPassword: string; newPassword: string },
    { rejectWithValue },
  ) => {
    try {
      const data = await authApi.changePassword(passwordData);
      return data;
    } catch (error) {
      return rejectWithValue(
        error instanceof Error ? error.message : "Change password failed",
      );
    }
  },
);
*/

const authSlice = createSlice({
  name: "auth",
  initialState,
  reducers: {
    setCredentials: (
      state,
      action: PayloadAction<{
        userId: string;
        username: string;
        token: string;
      }>,
    ) => {
      state.user = {
        userId: action.payload.userId,
        username: action.payload.username,
      };
      state.token = action.payload.token;
      state.isAuthenticated = true;
      state.error = null;

      // Store token in localStorage and cookie
      if (typeof window !== "undefined") {
        localStorage.setItem("authToken", action.payload.token);
        // Also set cookie for server-side rendering
        document.cookie = `token=${action.payload.token}; path=/; max-age=${7 * 24 * 60 * 60}; SameSite=lax`;
      }
    },
    clearAuth: (state) => {
      state.user = null;
      state.token = null;
      state.isAuthenticated = false;
      state.error = null;

      // Clear token and user data from localStorage and cookie
      if (typeof window !== "undefined") {
        localStorage.removeItem("authToken");
        localStorage.removeItem("userData");
        // Clear cookie
        document.cookie =
          "token=; path=/; expires=Thu, 01 Jan 1970 00:00:01 GMT";
      }
    },
    clearError: (state) => {
      state.error = null;
    },
  },
  extraReducers: (builder) => {
    // Login user
    builder
      .addCase(loginUser.pending, (state) => {
        state.isLoading = true;
        state.error = null;
      })
      .addCase(loginUser.fulfilled, (state, action) => {
        state.isLoading = false;
        // 適配後端回應格式 { userId, username, token }
        state.user = {
          userId: action.payload.userId,
          username: action.payload.username,
        };
        state.token = action.payload.token;
        state.isAuthenticated = true;
        state.error = null;

        // 同步保存到 localStorage 和 cookie
        if (typeof window !== "undefined") {
          localStorage.setItem("authToken", action.payload.token);
          localStorage.setItem(
            "userData",
            JSON.stringify({
              userId: action.payload.userId,
              username: action.payload.username,
            }),
          );
          // Also set cookie for server-side rendering
          document.cookie = `token=${action.payload.token}; path=/; max-age=${7 * 24 * 60 * 60}; SameSite=lax`;
        }
      })
      .addCase(loginUser.rejected, (state, action) => {
        state.isLoading = false;
        state.error = action.payload as string;
        state.isAuthenticated = false;
      });

    // Register user
    builder
      .addCase(registerUser.pending, (state) => {
        state.isLoading = true;
        state.error = null;
      })
      .addCase(registerUser.fulfilled, (state, action) => {
        state.isLoading = false;
        // 適配後端回應格式 { userId, username, token }
        state.user = {
          userId: action.payload.userId,
          username: action.payload.username,
        };
        state.token = action.payload.token;
        state.isAuthenticated = true;
        state.error = null;

        // 同步保存到 localStorage 和 cookie
        if (typeof window !== "undefined") {
          localStorage.setItem("authToken", action.payload.token);
          localStorage.setItem(
            "userData",
            JSON.stringify({
              userId: action.payload.userId,
              username: action.payload.username,
            }),
          );
          // Also set cookie for server-side rendering
          document.cookie = `token=${action.payload.token}; path=/; max-age=${7 * 24 * 60 * 60}; SameSite=lax`;
        }
      })
      .addCase(registerUser.rejected, (state, action) => {
        state.isLoading = false;
        state.error = action.payload as string;
        state.isAuthenticated = false;
      });

    // Logout user
    builder
      .addCase(logoutUser.pending, (state) => {
        state.isLoading = true;
      })
      .addCase(logoutUser.fulfilled, (state) => {
        state.isLoading = false;
        state.user = null;
        state.token = null;
        state.isAuthenticated = false;
        state.error = null;
      })
      .addCase(logoutUser.rejected, (state, action) => {
        state.isLoading = false;
        state.error = action.payload as string;
      });

    // Check auth status
    builder
      .addCase(checkAuthStatus.pending, (state) => {
        state.isLoading = true;
      })
      .addCase(checkAuthStatus.fulfilled, (state, action) => {
        state.isLoading = false;
        // 注意：後端沒有此端點，如果使用會拋出錯誤
        state.user = {
          userId: action.payload.userId,
          username: action.payload.username,
        };
        state.isAuthenticated = true;
        state.error = null;
      })
      .addCase(checkAuthStatus.rejected, (state) => {
        state.isLoading = false;
        state.isAuthenticated = false;
        state.user = null;
      });

    // Update user profile
    // 注意：後端暫不支援此功能，已移除對應 reducer
    /*
    builder
      .addCase(updateUserProfile.pending, (state) => {
        state.isLoading = true;
        state.error = null;
      })
      .addCase(updateUserProfile.fulfilled, (state, action) => {
        state.isLoading = false;
        state.user = action.payload.user;
        state.error = null;
      })
      .addCase(updateUserProfile.rejected, (state, action) => {
        state.isLoading = false;
        state.error = action.payload as string;
      });

    // Change password
    builder
      .addCase(changePassword.pending, (state) => {
        state.isLoading = true;
        state.error = null;
      })
      .addCase(changePassword.fulfilled, (state) => {
        state.isLoading = false;
        state.error = null;
      })
      .addCase(changePassword.rejected, (state, action) => {
        state.isLoading = false;
        state.error = action.payload as string;
      });
    */
  },
});

export const { setCredentials, clearAuth, clearError } = authSlice.actions;
export default authSlice.reducer;
