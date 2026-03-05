"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { MessageCardCompact } from "@/components";
import { useAuth } from "@/lib/hooks/useAuth";
import { bookmarksApi, Message, BookmarksResponse, Bookmark } from "@/lib/api";

export function BookmarksContent() {
  const { isAuthenticated, isLoading: authLoading } = useAuth();
  const router = useRouter();
  const [bookmarkedMessages, setBookmarkedMessages] = useState<Message[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    setMounted(true);
  }, []);

  // 如果未登入，重導向到登入頁面
  useEffect(() => {
    if (mounted && !authLoading && !isAuthenticated) {
      router.push("/login?redirect=/bookmarks");
    }
  }, [mounted, isAuthenticated, authLoading, router]);

  // 獲取收藏的留言
  useEffect(() => {
    if (isAuthenticated && mounted) {
      fetchBookmarks();
    }
  }, [isAuthenticated, mounted]);

  const fetchBookmarks = async () => {
    try {
      setIsLoading(true);
      setError(null);

      // 使用 bookmarks API 獲取收藏的留言
      const response: BookmarksResponse = await bookmarksApi.getBookmarks();

      // 從 bookmarks 中提取 message 物件
      const messages = response.bookmarks
        .map((bookmark: Bookmark) => bookmark.message)
        .filter((message): message is Message => message !== undefined);

      setBookmarkedMessages(messages);
    } catch (err) {
      console.error("Failed to fetch bookmarks:", err);
      setError(err instanceof Error ? err.message : "獲取收藏失敗");
      setBookmarkedMessages([]);
    } finally {
      setIsLoading(false);
    }
  };

  // 載入中狀態
  if (!mounted || authLoading || (isLoading && isAuthenticated)) {
    return (
      <div className="flex items-center justify-center min-h-[200px]">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary-green"></div>
      </div>
    );
  }

  // 未登入狀態
  if (!isAuthenticated) {
    return null; // 會被重導向到登入頁面
  }

  return (
    <div className="space-y-6">
      {/* 操作區域 */}
      <div className="flex items-center justify-between">
        <div className="flex items-center space-x-4">
          <Link
            href="/profile"
            className="text-sm text-text-secondary hover:text-primary-green transition-colors"
          >
            ← 返回個人資料
          </Link>
          <button
            onClick={fetchBookmarks}
            disabled={isLoading}
            className="px-3 py-1 text-sm border border-stroke rounded-md hover:bg-gray-50 disabled:opacity-50 transition-colors"
          >
            {isLoading ? "刷新中..." : "刷新"}
          </button>
        </div>
      </div>

      {/* 錯誤狀態 */}
      {error && (
        <div className="p-4 bg-red-50 border border-red-200 rounded-lg">
          <p className="text-sm text-red-600">錯誤: {error}</p>
          <button
            onClick={fetchBookmarks}
            className="mt-2 text-sm text-red-700 hover:text-red-800 font-medium"
            disabled={isLoading}
          >
            重試
          </button>
        </div>
      )}

      {/* 收藏列表 */}
      {bookmarkedMessages.length === 0 && !error ? (
        <div className="text-center py-12">
          <div className="w-16 h-16 mx-auto mb-4 bg-gray-100 rounded-full flex items-center justify-center">
            <svg
              className="w-8 h-8 text-gray-400"
              fill="currentColor"
              viewBox="0 0 20 20"
            >
              <path d="M3.172 5.172a4 4 0 015.656 0L10 6.343l1.172-1.171a4 4 0 115.656 5.656L10 17.657l-6.828-6.829a4 4 0 010-5.656z" />
            </svg>
          </div>
          <h3 className="text-lg font-medium text-text-primary mb-2">
            暫無收藏
          </h3>
          <p className="text-text-secondary mb-4">您還沒有收藏任何留言</p>
          <Link href="/messages" className="btn-primary">
            去留言板看看
          </Link>
        </div>
      ) : (
        <>
          {/* 收藏統計 */}
          {bookmarkedMessages.length > 0 && (
            <div className="text-sm text-text-secondary">
              共 {bookmarkedMessages.length} 則收藏
            </div>
          )}

          {/* 收藏列表 */}
          <div className="space-y-4">
            {bookmarkedMessages.map((message: Message) => (
              <MessageCardCompact key={message.messageId} message={message} />
            ))}
          </div>
        </>
      )}
    </div>
  );
}
