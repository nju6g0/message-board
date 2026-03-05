import { useCallback, useEffect } from "react";
import { useAppDispatch, useAppSelector } from "@/lib/store/hooks";
import {
  loginUser,
  registerUser,
  logoutUser,
  checkAuthStatus,
  clearError,
} from "@/lib/store/slices/authSlice";
import {
  selectCurrentUser,
  selectIsAuthenticated,
  selectAuthLoading,
  selectAuthError,
} from "@/lib/store/selectors";
import { useNotifications } from "./useNotifications";

export const useAuth = () => {
  const dispatch = useAppDispatch();
  const { showSuccess, showError } = useNotifications();

  const user = useAppSelector(selectCurrentUser);
  const isAuthenticated = useAppSelector(selectIsAuthenticated);
  const isLoading = useAppSelector(selectAuthLoading);
  const error = useAppSelector(selectAuthError);

  const login = useCallback(
    async (email: string, password: string) => {
      try {
        const result = await dispatch(loginUser({ email, password })).unwrap();
        showSuccess("登入成功！");
        return result;
      } catch (error) {
        console.error("useAuth: Login error:", error);
        showError(error as string);
        throw error;
      }
    },
    [dispatch, showSuccess, showError],
  );

  const register = useCallback(
    async (username: string, email: string, password: string) => {
      try {
        const result = await dispatch(
          registerUser({ username, email, password }),
        ).unwrap();
        showSuccess("註冊成功！");
        return result;
      } catch (error) {
        showError(error as string);
        throw error;
      }
    },
    [dispatch, showSuccess, showError],
  );

  const logout = useCallback(async () => {
    try {
      await dispatch(logoutUser()).unwrap();
      showSuccess("已成功登出");
    } catch (error) {
      showError(error as string);
    }
  }, [dispatch, showSuccess, showError]);

  const checkAuth = useCallback(async () => {
    try {
      await dispatch(checkAuthStatus()).unwrap();
    } catch (error) {
      // 不需要顯示錯誤，因為用戶可能未登入
    }
  }, [dispatch]);

  const clearAuthError = useCallback(() => {
    dispatch(clearError());
  }, [dispatch]);

  // 不需要在 mount 時調用 checkAuth，因為初始狀態已經從 localStorage 恢復
  // checkAuth 留給需要驗證 token 有效性的場景使用

  return {
    user,
    isAuthenticated,
    isLoading,
    error,
    login,
    register,
    logout,
    checkAuth,
    clearAuthError,
  };
};
