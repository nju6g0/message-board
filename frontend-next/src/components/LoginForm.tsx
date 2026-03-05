"use client";

import { useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import { Eye, EyeOff } from "lucide-react";
import { useAuth } from "@/lib/hooks/useAuth";

export default function LoginForm() {
  const router = useRouter();
  const { login, isLoading, error, isAuthenticated, clearAuthError } =
    useAuth();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);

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

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    e.stopPropagation();

    // 防止重複提交
    if (isLoading) {
      return;
    }

    // 表單驗證
    if (!email || !password) {
      alert("請填寫電子郵件和密碼");
      return;
    }

    try {
      await login(email, password);
      // 登入成功後會由 useEffect 自動重定向到 /messages
    } catch (error) {
      console.error("Login failed:", error);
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
            autoComplete="username"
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
              placeholder="輸入密碼"
              required
              autoComplete="current-password"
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

        {/* Login Button */}
        <button
          type="submit"
          disabled={isLoading}
          className="btn-primary w-full disabled:opacity-50 disabled:cursor-not-allowed"
        >
          {isLoading ? "登入中..." : "登入"}
        </button>
      </form>
    </>
  );
}
