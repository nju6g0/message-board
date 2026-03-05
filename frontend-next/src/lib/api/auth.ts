import { apiRequest } from "./config";

export interface LoginCredentials {
  email: string;
  password: string;
}

export interface RegisterData {
  username: string; // 後端使用 username 而不是 name
  email: string;
  password: string;
}

// 後端回應格式
export interface AuthResponse {
  userId: string;
  username: string;
  token: string;
}

export const authApi = {
  // Login user
  login: async (credentials: LoginCredentials): Promise<AuthResponse> => {
    return apiRequest<AuthResponse>({
      method: "POST",
      url: "/auth/login",
      data: credentials,
    });
  },

  // Register user
  register: async (userData: RegisterData): Promise<AuthResponse> => {
    return apiRequest<AuthResponse>({
      method: "POST",
      url: "/auth/register",
      data: userData,
    });
  },

  // 注意：後端沒有提供以下端點，這些是前端預留的
  // 如果需要可以聯繫後端開發者添加

  // 獲取當前用戶信息 - 後端未提供此端點
  getCurrentUser: async (): Promise<{ userId: string; username: string }> => {
    throw new Error("getCurrentUser endpoint not available on backend");
  },

  // 登出 - 後端未提供此端點（JWT 無狀態）
  logout: async (): Promise<{ message: string }> => {
    // JWT 是無狀態的，前端只需清除本地 token
    return Promise.resolve({ message: "Logged out successfully" });
  },

  // 刷新 token - 後端未提供此端點
  refreshToken: async (): Promise<AuthResponse> => {
    throw new Error("refreshToken endpoint not available on backend");
  },

  // 更新用戶資料 - 後端未提供此端點
  updateProfile: async (): Promise<{ userId: string; username: string }> => {
    throw new Error("updateProfile endpoint not available on backend");
  },

  // 變更密碼 - 後端未提供此端點
  changePassword: async (): Promise<{ message: string }> => {
    throw new Error("changePassword endpoint not available on backend");
  },

  // 請求重設密碼 - 後端未提供此端點
  requestPasswordReset: async (): Promise<{ message: string }> => {
    throw new Error("requestPasswordReset endpoint not available on backend");
  },

  // 重設密碼 - 後端未提供此端點
  resetPassword: async (): Promise<{ message: string }> => {
    throw new Error("resetPassword endpoint not available on backend");
  },
};
