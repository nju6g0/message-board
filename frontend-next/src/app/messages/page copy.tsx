"use client";

import { useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import { MessageCardCompact, Pagination } from "@/components";
import { useAuth } from "@/lib/hooks/useAuth";
import { messagesApi, Message, MessagesResponse } from "@/lib/api";

export default function MessagesPage() {
  const router = useRouter();
  const { isAuthenticated, isLoading: authLoading } = useAuth();
  const [messages, setMessages] = useState<Message[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [currentPage, setCurrentPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [totalCount, setTotalCount] = useState(0);
  const messagesPerPage = 20;

  // 獲取訊息數據
  const fetchMessages = async (page: number = 1) => {
    try {
      setIsLoading(true);
      setError(null);

      const response: MessagesResponse = await messagesApi.getMessages({
        page,
        limit: messagesPerPage,
        includeReplies: false, // 列表頁不包含回覆，詳細頁才顯示
      });

      setMessages(response.messages);
      setCurrentPage(response.pagination.currentPage);
      setTotalPages(response.pagination.totalPages);
      setTotalCount(response.pagination.totalCount);
    } catch (err) {
      console.error("Failed to fetch messages:", err);
      setError(err instanceof Error ? err.message : "獲取訊息失敗");
    } finally {
      setIsLoading(false);
    }
  };

  // 檢查登入狀態
  // useEffect(() => {
  //   if (!authLoading && !isAuthenticated) {
  //     router.push("/login");
  //   }
  // }, [isAuthenticated, authLoading, router]);

  // 獲取訊息數據
  // useEffect(() => {
  //   if (isAuthenticated && !authLoading) {
  //     fetchMessages(currentPage);
  //   }
  // }, [isAuthenticated, authLoading, currentPage]);

  useEffect(() => {
    fetchMessages(currentPage);
  }, []);

  // 處理分頁變更
  const handlePageChange = (page: number) => {
    setCurrentPage(page);
  };

  // 如果正在檢查登入狀態或未登入，顯示加載狀態
  if (isLoading) {
    return (
      <div className="min-h-screen bg-page-bg flex items-center justify-center">
        <div className="text-center">
          <div className="w-8 h-8 border-4 border-primary-green border-t-transparent rounded-full animate-spin mx-auto mb-4"></div>
          <p className="text-text-secondary">Loading...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-page-bg">
      <main className="max-w-2xl mx-auto px-4 py-8">
        {/* Header */}
        <div className="flex items-center justify-between mb-6">
          <div>
            <h1 className="text-h2 text-text-primary">留言板</h1>
            {totalCount > 0 && (
              <p className="text-sm text-text-secondary mt-1">
                共 {totalCount} 則留言
              </p>
            )}
          </div>
          <button className="btn-primary">發表新留言</button>
        </div>

        {/* Error State */}
        {error && (
          <div className="mb-6 p-4 bg-red-50 border border-red-200 rounded-lg">
            <p className="text-sm text-red-600">錯誤: {error}</p>
            <button
              onClick={() => fetchMessages(currentPage)}
              className="mt-2 text-sm text-red-700 hover:text-red-800 font-medium"
            >
              重新載入
            </button>
          </div>
        )}

        {/* Loading State */}
        {isLoading && (
          <div className="flex items-center justify-center py-12">
            <div className="w-6 h-6 border-2 border-primary-green border-t-transparent rounded-full animate-spin mr-3"></div>
            <span className="text-text-secondary">載入中...</span>
          </div>
        )}

        {/* Empty State */}
        {!isLoading && !error && messages.length === 0 && (
          <div className="text-center py-12">
            <p className="text-text-secondary mb-4">目前還沒有任何留言</p>
            <button className="btn-primary">發表第一則留言</button>
          </div>
        )}

        {/* Message List */}
        {!isLoading && !error && messages.length > 0 && (
          <>
            <div className="space-y-4 mb-8">
              {messages.map((message) => (
                <MessageCardCompact key={message.messageId} message={message} />
              ))}
            </div>

            {/* Pagination */}
            {totalPages > 1 && (
              <Pagination
                currentPage={currentPage}
                totalPages={totalPages}
                onPageChange={handlePageChange}
              />
            )}
          </>
        )}
      </main>
    </div>
  );
}
