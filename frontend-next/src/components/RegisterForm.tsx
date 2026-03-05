"use client";

import { useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import { Eye, EyeOff } from "lucide-react";
import { useAuth } from "@/lib/hooks/useAuth";

export default function RegisterForm() {
  const router = useRouter();
  const { register, isLoading, error, isAuthenticated, clearAuthError } =
    useAuth();
  const [username, setUsername] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);

  // 如果已經登入，重定向到 messages 頁面
  useEffect(() => {
    if (isAuthenticated) {
      router.push("/messages");
    }
  }, [isAuthenticated, router]);

  // 清除錯誤當組件 unmount
  useEffect(() => {
    return () => {
      clearAuthError();
    };
  }, []);

  const validateForm = () => {
    // 檢查必填字段
    if (!username || !email || !password || !confirmPassword) {
      alert("請填寫所有必填欄位");
      return false;
    }

    // 檢查使用者名稱長度
    if (username.length < 3 || username.length > 20) {
      alert("使用者名稱必須為 3-20 個字元");
      return false;
    }

    // 檢查使用者名稱格式
    if (!/^[a-zA-Z0-9_]+$/.test(username)) {
      alert("使用者名稱只能包含英數字和底線");
      return false;
    }

    // 檢查 email 格式
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!emailRegex.test(email)) {
      alert("請輸入有效的電子郵件地址");
      return false;
    }

    // 檢查密碼長度
    if (password.length < 8 || password.length > 50) {
      alert("密碼必須為 8-50 個字元");
      return false;
    }

    // 檢查密碼確認
    if (password !== confirmPassword) {
      alert("密碼和確認密碼不一致");
      return false;
    }

    return true;
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    e.stopPropagation();

    // 防止重複提交
    if (isLoading) {
      return;
    }

    // 表單驗證
    if (!validateForm()) {
      return;
    }

    try {
      await register(username, email, password);
      // 註冊成功後會由 useEffect 自動重定向到 /messages
    } catch (error) {
      console.error("RegisterForm: Registration failed:", error);
      // 錯誤訊息會由 useAuth hook 中的 showError 顯示
    }
  };

  return (
    <>
      {/* 顯示錯誤訊息 */}
      {error && (
        <div className="mb-4 p-3 bg-red-50 border border-red-200 rounded-lg">
          <p className="text-sm text-red-600">{error}</p>
        </div>
      )}

      {/* Form */}
      <form onSubmit={handleSubmit} className="space-y-5">
        {/* Username Field */}
        <div>
          <label
            htmlFor="username"
            className="block text-body font-medium text-text-primary mb-2"
          >
            使用者名稱
          </label>
          <input
            id="username"
            type="text"
            value={username}
            onChange={(e) => setUsername(e.target.value)}
            className="input-field"
            placeholder="輸入使用者名稱 (3-20字元)"
            required
            autoComplete="username"
            minLength={3}
            maxLength={20}
          />
          <p className="text-xs text-text-secondary mt-1">
            只能包含英數字和底線
          </p>
        </div>

        {/* Email Field */}
        <div>
          <label
            htmlFor="email"
            className="block text-body font-medium text-text-primary mb-2"
          >
            電子郵件
          </label>
          <input
            id="email"
            type="email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            className="input-field"
            placeholder="your@email.com"
            required
            autoComplete="email"
          />
        </div>

        {/* Password Field */}
        <div>
          <label
            htmlFor="password"
            className="block text-body font-medium text-text-primary mb-2"
          >
            密碼
          </label>
          <div className="relative">
            <input
              id="password"
              type={showPassword ? "text" : "password"}
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              className="input-field pr-12"
              placeholder="輸入密碼 (8-50字元)"
              required
              autoComplete="new-password"
              minLength={8}
              maxLength={50}
            />
            <button
              type="button"
              onClick={() => setShowPassword(!showPassword)}
              className="absolute right-4 top-1/2 -translate-y-1/2 text-text-secondary hover:text-text-primary transition-colors"
            >
              {showPassword ? (
                <EyeOff className="w-5 h-5" />
              ) : (
                <Eye className="w-5 h-5" />
              )}
            </button>
          </div>
        </div>

        {/* Confirm Password Field */}
        <div>
          <label
            htmlFor="confirmPassword"
            className="block text-body font-medium text-text-primary mb-2"
          >
            確認密碼
          </label>
          <div className="relative">
            <input
              id="confirmPassword"
              type={showConfirmPassword ? "text" : "password"}
              value={confirmPassword}
              onChange={(e) => setConfirmPassword(e.target.value)}
              className="input-field pr-12"
              placeholder="再次輸入密碼"
              required
              autoComplete="new-password"
            />
            <button
              type="button"
              onClick={() => setShowConfirmPassword(!showConfirmPassword)}
              className="absolute right-4 top-1/2 -translate-y-1/2 text-text-secondary hover:text-text-primary transition-colors"
            >
              {showConfirmPassword ? (
                <EyeOff className="w-5 h-5" />
              ) : (
                <Eye className="w-5 h-5" />
              )}
            </button>
          </div>
          {password && confirmPassword && password !== confirmPassword && (
            <p className="text-xs text-red-600 mt-1">密碼不一致</p>
          )}
        </div>

        {/* Register Button */}
        <button
          type="submit"
          disabled={isLoading}
          className="btn-primary w-full disabled:opacity-50 disabled:cursor-not-allowed"
        >
          {isLoading ? "註冊中..." : "註冊帳號"}
        </button>
      </form>
    </>
  );
}
