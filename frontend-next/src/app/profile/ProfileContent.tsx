"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { Avatar } from "@/components";
import { useAuth } from "@/lib/hooks/useAuth";

export function ProfileContent() {
  const { user, isAuthenticated, isLoading } = useAuth();
  const router = useRouter();
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    setMounted(true);
  }, []);

  // 如果未登入，重導向到登入頁面
  useEffect(() => {
    if (mounted && !isLoading && !isAuthenticated) {
      router.push("/login?redirect=/profile");
    }
  }, [mounted, isAuthenticated, isLoading, router]);

  // 載入中狀態
  if (!mounted || isLoading) {
    return (
      <div className="flex items-center justify-center min-h-[400px]">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary-green"></div>
      </div>
    );
  }

  // 未登入狀態
  if (!isAuthenticated || !user) {
    return null; // 會被重導向到登入頁面
  }

  return (
    <div className="space-y-8">
      {/* 頁面標題 */}
      <div className="text-center">
        <h1 className="text-h1 text-text-primary mb-2">使用者資訊</h1>
        <p className="text-body text-text-secondary">
          管理您的個人資料和偏好設定
        </p>
      </div>

      {/* 用戶基本資訊卡片 */}
      <div className="bg-card-surface rounded-lg border border-stroke p-8">
        <div className="flex flex-col sm:flex-row items-center sm:items-start gap-6">
          {/* 頭像 */}
          <div className="flex-shrink-0">
            <Avatar src={undefined} alt={user.username} size="xl" />
          </div>

          {/* 用戶資訊 */}
          <div className="flex-1 text-center sm:text-left space-y-4">
            <div>
              <h2 className="text-h2 text-text-primary mb-1">
                {user.username}
              </h2>
              <p className="text-sm text-text-secondary">
                用戶 ID: {user.userId}
              </p>
            </div>

            {/* 用戶統計 - 示例數據 */}
            <div className="flex justify-center sm:justify-start gap-6 text-sm">
              <div className="text-center sm:text-left">
                <div className="font-medium text-text-primary">加入時間</div>
                <div className="text-text-secondary">2024年3月</div>
              </div>
              <div className="text-center sm:text-left">
                <div className="font-medium text-text-primary">發表留言</div>
                <div className="text-text-secondary">-- 則</div>
              </div>
              <div className="text-center sm:text-left">
                <div className="font-medium text-text-primary">收藏數</div>
                <div className="text-text-secondary">-- 個</div>
              </div>
            </div>

            {/* Email 欄位 - 如果有的話 */}
            {/* <div className="pt-2">
              <label className="text-sm font-medium text-text-primary block mb-1">
                Email
              </label>
              <p className="text-text-secondary">user@example.com</p>
            </div> */}
          </div>
        </div>
      </div>

      {/* 功能連結卡片 */}
      <div className="grid sm:grid-cols-2 gap-6">
        {/* 我的收藏 */}
        <Link
          href="/bookmarks"
          className="bg-card-surface border border-stroke rounded-lg p-6 hover:shadow-md hover:border-primary-green transition-all duration-200 group"
        >
          <div className="flex items-center gap-4">
            <div className="w-12 h-12 bg-yellow-100 rounded-lg flex items-center justify-center group-hover:bg-yellow-200 transition-colors">
              <svg
                className="w-6 h-6 text-yellow-600"
                fill="currentColor"
                viewBox="0 0 20 20"
              >
                <path d="M3.172 5.172a4 4 0 015.656 0L10 6.343l1.172-1.171a4 4 0 115.656 5.656L10 17.657l-6.828-6.829a4 4 0 010-5.656z" />
              </svg>
            </div>
            <div className="flex-1">
              <h3 className="font-medium text-text-primary mb-1">我的收藏</h3>
              <p className="text-sm text-text-secondary">
                查看您收藏的所有留言
              </p>
            </div>
            <svg
              className="w-5 h-5 text-text-secondary group-hover:text-primary-green transition-colors"
              fill="none"
              stroke="currentColor"
              viewBox="0 0 24 24"
            >
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                strokeWidth={2}
                d="M9 5l7 7-7 7"
              />
            </svg>
          </div>
        </Link>

        {/* 與我有關的留言 */}
        <Link
          href="/messages/related"
          className="bg-card-surface border border-stroke rounded-lg p-6 hover:shadow-md hover:border-primary-green transition-all duration-200 group"
        >
          <div className="flex items-center gap-4">
            <div className="w-12 h-12 bg-blue-100 rounded-lg flex items-center justify-center group-hover:bg-blue-200 transition-colors">
              <svg
                className="w-6 h-6 text-blue-600"
                fill="none"
                stroke="currentColor"
                viewBox="0 0 24 24"
              >
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  strokeWidth={2}
                  d="M8 12h.01M12 12h.01M16 12h.01M21 12c0 4.418-4.03 8-9 8a9.863 9.863 0 01-4.255-.949L3 20l1.395-3.72C3.512 15.042 3 13.574 3 12c0-4.418 4.03-8 9-8s9 3.582 9 8z"
                />
              </svg>
            </div>
            <div className="flex-1">
              <h3 className="font-medium text-text-primary mb-1">
                與我有關的留言
              </h3>
              <p className="text-sm text-text-secondary">
                查看您發表的留言和回覆
              </p>
            </div>
            <svg
              className="w-5 h-5 text-text-secondary group-hover:text-primary-green transition-colors"
              fill="none"
              stroke="currentColor"
              viewBox="0 0 24 24"
            >
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                strokeWidth={2}
                d="M9 5l7 7-7 7"
              />
            </svg>
          </div>
        </Link>
      </div>

      {/* 其他功能 */}
      <div className="bg-card-surface border border-stroke rounded-lg p-6">
        <h3 className="text-lg font-medium text-text-primary mb-4">帳戶設定</h3>

        <div className="space-y-3">
          <button className="flex items-center text-sm text-text-secondary hover:text-text-primary transition-colors">
            <svg
              className="w-4 h-4 mr-2"
              fill="none"
              stroke="currentColor"
              viewBox="0 0 24 24"
            >
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                strokeWidth={2}
                d="M15.232 5.232l3.536 3.536m-2.036-5.036a2.5 2.5 0 113.536 3.536L6.5 21.036H3v-3.572L16.732 3.732z"
              />
            </svg>
            編輯個人資料
          </button>

          <button className="flex items-center text-sm text-text-secondary hover:text-text-primary transition-colors">
            <svg
              className="w-4 h-4 mr-2"
              fill="none"
              stroke="currentColor"
              viewBox="0 0 24 24"
            >
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                strokeWidth={2}
                d="M12 15v2m-6 4h12a2 2 0 002-2v-6a2 2 0 00-2-2H6a2 2 0 00-2 2v6a2 2 0 002 2zm10-10V7a4 4 0 00-8 0v4h8z"
              />
            </svg>
            變更密碼
          </button>

          <button className="flex items-center text-sm text-text-secondary hover:text-text-primary transition-colors">
            <svg
              className="w-4 h-4 mr-2"
              fill="none"
              stroke="currentColor"
              viewBox="0 0 24 24"
            >
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                strokeWidth={2}
                d="M10.325 4.317c.426-1.756 2.924-1.756 3.35 0a1.724 1.724 0 002.573 1.066c1.543-.94 3.31.826 2.37 2.37a1.724 1.724 0 001.065 2.572c1.756.426 1.756 2.924 0 3.35a1.724 1.724 0 00-1.066 2.573c.94 1.543-.826 3.31-2.37 2.37a1.724 1.724 0 00-2.572 1.065c-.426 1.756-2.924 1.756-3.35 0a1.724 1.724 0 00-2.573-1.066c-1.543.94-3.31-.826-2.37-2.37a1.724 1.724 0 00-1.065-2.572c-1.756-.426-1.756-2.924 0-3.35a1.724 1.724 0 001.066-2.573c-.94-1.543.826-3.31 2.37-2.37.996.608 2.296.07 2.572-1.065z"
              />
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                strokeWidth={2}
                d="M15 12a3 3 0 11-6 0 3 3 0 016 0z"
              />
            </svg>
            偏好設定
          </button>
        </div>
      </div>

      {/* 返回按鈕 */}
      <div className="text-center">
        <Link
          href="/messages"
          className="inline-flex items-center px-4 py-2 text-sm border border-stroke text-text-secondary hover:text-text-primary hover:border-primary-green rounded-md transition-colors"
        >
          <svg
            className="w-4 h-4 mr-2"
            fill="none"
            stroke="currentColor"
            viewBox="0 0 24 24"
          >
            <path
              strokeLinecap="round"
              strokeLinejoin="round"
              strokeWidth={2}
              d="M10 19l-7-7m0 0l7-7m-7 7h18"
            />
          </svg>
          返回留言板
        </Link>
      </div>
    </div>
  );
}
