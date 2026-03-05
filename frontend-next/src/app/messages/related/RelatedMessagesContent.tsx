"use client";

import { useEffect, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import Link from "next/link";
import { MessageCardCompact, Pagination } from "@/components";
import { useAuth } from "@/lib/hooks/useAuth";
import { messagesApi, Message, MessagesResponse } from "@/lib/api";

export function RelatedMessagesContent() {
  const { isAuthenticated, isLoading: authLoading } = useAuth();
  const router = useRouter();
  const searchParams = useSearchParams();
  const [messages, setMessages] = useState<Message[]>([]);
  const [pagination, setPagination] = useState({
    currentPage: 1,
    totalPages: 1,
    totalCount: 0,
    limit: 5,
  });
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    setMounted(true);
  }, []);

  // 如果未登入，重導向到登入頁面
  useEffect(() => {
    if (mounted && !authLoading && !isAuthenticated) {
      router.push("/login?redirect=/messages/related");
    }
  }, [mounted, isAuthenticated, authLoading, router]);

  // 監聽 URL 參數變化，同步獲取數據
  useEffect(() => {
    if (isAuthenticated && mounted) {
      const currentPageFromUrl = parseInt(searchParams.get("page") || "1", 10);
      fetchRelatedMessages(currentPageFromUrl);
    }
  }, [isAuthenticated, mounted, searchParams]);

  // 獲取相關留言
  const fetchRelatedMessages = async (page: number = 1) => {
    try {
      setIsLoading(true);
      setError(null);

      const response: MessagesResponse = await messagesApi.getRelatedMessages({
        page,
        limit: 5,
      });

      setMessages(response.messages);
      setPagination(response.pagination);
    } catch (err) {
      console.error("Failed to fetch related messages:", err);
      setError(err instanceof Error ? err.message : "獲取相關留言失敗");
    } finally {
      setIsLoading(false);
    }
  };

  // 處理分頁變更
  const handlePageChange = (page: number) => {
    const newUrl = new URL("/messages/related", window.location.origin);

    if (page === 1) {
      newUrl.search = "";
    } else {
      newUrl.searchParams.set("page", page.toString());
    }

    router.push(newUrl.pathname + newUrl.search);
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
            onClick={() => fetchRelatedMessages(pagination.currentPage)}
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
            onClick={() => fetchRelatedMessages(pagination.currentPage)}
            className="mt-2 text-sm text-red-700 hover:text-red-800 font-medium"
            disabled={isLoading}
          >
            重試
          </button>
        </div>
      )}

      {/* 留言統計 */}
      {pagination.totalCount > 0 && (
        <div className="text-sm text-text-secondary">
          共 {pagination.totalCount} 則相關留言
        </div>
      )}

      {/* 相關留言列表 */}
      {messages.length === 0 && !error ? (
        <div className="text-center py-12">
          <div className="w-16 h-16 mx-auto mb-4 bg-gray-100 rounded-full flex items-center justify-center">
            <svg
              className="w-8 h-8 text-gray-400"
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
          <h3 className="text-lg font-medium text-text-primary mb-2">
            暫無相關留言
          </h3>
          <p className="text-text-secondary mb-4">
            您還沒有發表任何留言，也沒有人提及您
          </p>
          <Link href="/messages" className="btn-primary">
            去留言板發表第一則留言
          </Link>
        </div>
      ) : (
        <>
          {/* 留言列表 */}
          <div className="space-y-4 mb-8">
            {messages.map((message: Message) => (
              <MessageCardCompact key={message.messageId} message={message} />
            ))}
          </div>

          {/* 分頁 */}
          {pagination.totalPages > 1 && (
            <Pagination
              currentPage={pagination.currentPage}
              totalPages={pagination.totalPages}
              onPageChange={handlePageChange}
            />
          )}
        </>
      )}
    </div>
  );
}
