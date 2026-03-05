"use client";

import { useState, useEffect } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { MessageCardCompact, Pagination, NewMessageForm } from "@/components";
import { useAuth } from "@/lib/hooks/useAuth";
import { messagesApi, Message, MessagesResponse } from "@/lib/api";
import { useNotifications } from "@/lib/hooks/useNotifications";

interface MessagesClientProps {
  initialData: MessagesResponse;
}

export function MessagesClient({ initialData }: MessagesClientProps) {
  console.log("Initial messages data:", initialData);
  const router = useRouter();
  const searchParams = useSearchParams();
  const { isAuthenticated } = useAuth();
  const { showSuccess, showError } = useNotifications();
  const [messages, setMessages] = useState(initialData.messages);
  const [pagination, setPagination] = useState(initialData.pagination);
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [isSubmittingMessage, setIsSubmittingMessage] = useState(false);
  const [showNewMessageForm, setShowNewMessageForm] = useState(false);
  const [hasLoadedPersonalData, setHasLoadedPersonalData] = useState(false);

  // 當用戶登入狀態確定後，獲取包含收藏狀態的數據
  useEffect(() => {
    if (isAuthenticated && !hasLoadedPersonalData) {
      const currentPageFromUrl = parseInt(searchParams.get("page") || "1", 10);
      fetchMessagesForPage(currentPageFromUrl, true);
      setHasLoadedPersonalData(true);
    }
  }, [isAuthenticated, hasLoadedPersonalData, searchParams]);

  // 監聽 URL 參數變化，同步獲取數據
  useEffect(() => {
    const currentPageFromUrl = parseInt(searchParams.get("page") || "1", 10);

    // 如果 URL 中的頁碼與當前狀態不匹配，重新獲取數據
    if (currentPageFromUrl !== pagination.currentPage) {
      fetchMessagesForPage(currentPageFromUrl);
    }
  }, [searchParams, pagination.currentPage]);

  // 獲取指定頁面的數據
  const fetchMessagesForPage = async (
    page: number,
    isInitialPersonalLoad: boolean = false,
  ) => {
    try {
      // 只有在非初始個人化載入時才顯示刷新狀態，避免閃爍
      if (!isInitialPersonalLoad) {
        setIsRefreshing(true);
      }
      setError(null);

      const response = await messagesApi.getMessages({
        page,
        limit: pagination.limit || 5,
        includeReplies: true,
      });
      console.log("Fetched messages for page:", page, response);

      setMessages(response.messages);
      setPagination(response.pagination);
    } catch (err) {
      console.error("Failed to fetch messages for page:", err);
      setError(err instanceof Error ? err.message : "获取数据失败");
    } finally {
      if (!isInitialPersonalLoad) {
        setIsRefreshing(false);
      }
    }
  };

  // 刷新消息數據（客户端操作）
  const refreshMessages = async () => {
    const currentPageFromUrl = parseInt(searchParams.get("page") || "1", 10);
    await fetchMessagesForPage(currentPageFromUrl);
  };

  // 處理分頁變更 - 使用 Next.js 路由（觸發 ISG）
  const handlePageChange = (page: number) => {
    // 構建新的 URL
    const newUrl = new URL("/messages", window.location.origin);

    if (page === 1) {
      // 第一頁不需要 page 參數
      newUrl.search = "";
    } else {
      newUrl.searchParams.set("page", page.toString());
    }

    // 使用 router.push 導航到新頁面
    router.push(newUrl.pathname + newUrl.search);
  };

  // 處理新留言提交
  const handleSubmitNewMessage = async (data: {
    content: string;
    nickname: string;
    isAnonymous: boolean;
  }) => {
    try {
      setIsSubmittingMessage(true);
      setError(null);

      // 創建新留言
      await messagesApi.createMessage(data);

      // 提交成功後的處理
      showSuccess("留言發表成功！");

      // 隱藏表單
      setShowNewMessageForm(false);

      // 刷新留言列表 - 回到第一頁顯示最新留言
      router.push("/messages");
      await refreshMessages();
    } catch (err) {
      console.error("Failed to create message:", err);
      const errorMessage = err instanceof Error ? err.message : "發表留言失敗";
      setError(errorMessage);
      showError(errorMessage);
    } finally {
      setIsSubmittingMessage(false);
    }
  };

  // 處理取消新留言表單
  const handleCancelNewMessage = () => {
    setShowNewMessageForm(false);
  };

  return (
    <>
      {/* 頁面標題和發表新留言按鈕 */}
      <div className="flex items-center justify-between mb-6">
        <div className="flex-1">
          {pagination.totalCount > 0 && (
            <p className="text-sm text-text-secondary">
              共 {pagination.totalCount} 則留言
            </p>
          )}
        </div>
        <button
          onClick={() => setShowNewMessageForm(!showNewMessageForm)}
          className="btn-primary"
          disabled={isSubmittingMessage}
        >
          {showNewMessageForm ? "取消發表" : "發表新留言"}
        </button>
      </div>

      {/* 新留言表單 */}
      {showNewMessageForm && (
        <NewMessageForm
          onSubmit={handleSubmitNewMessage}
          onCancel={handleCancelNewMessage}
          isSubmitting={isSubmittingMessage}
        />
      )}

      {/* 刷新按鈕和錯誤狀態 */}
      <div className="flex items-center justify-between mb-4">
        <div className="flex items-center space-x-2">
          <button
            onClick={refreshMessages}
            disabled={isRefreshing}
            className="px-3 py-1 text-sm border border-stroke rounded-md hover:bg-gray-50 disabled:opacity-50"
          >
            {isRefreshing ? (
              <>
                <div className="w-3 h-3 border border-gray-400 border-t-transparent rounded-full animate-spin inline-block mr-1"></div>
                刷新中...
              </>
            ) : (
              "刷新"
            )}
          </button>

          {/* 登入狀態提示 */}
          {!isAuthenticated && (
            <p className="text-xs text-text-secondary">
              <a href="/login" className="text-primary-green hover:underline">
                登入
              </a>{" "}
              後可收藏留言和管理自己的留言
            </p>
          )}
        </div>
      </div>

      {/* 錯誤狀態 */}
      {error && (
        <div className="mb-6 p-4 bg-red-50 border border-red-200 rounded-lg">
          <p className="text-sm text-red-600">錯誤: {error}</p>
          <button
            onClick={refreshMessages}
            className="mt-2 text-sm text-red-700 hover:text-red-800 font-medium"
            disabled={isRefreshing}
          >
            重新加載
          </button>
        </div>
      )}

      {/* 空狀態 */}
      {messages.length === 0 && !error && (
        <div className="text-center py-12">
          <p className="text-text-secondary mb-4">目前還沒有任何留言</p>
          <div className="space-x-2">
            <button
              onClick={() => setShowNewMessageForm(true)}
              className="btn-primary"
            >
              發表第一則留言
            </button>
            {!isAuthenticated && (
              <p className="text-xs text-text-secondary mt-2">
                無需登入即可匿名發表留言
              </p>
            )}
          </div>
        </div>
      )}

      {/* 消息列表 */}
      {messages.length > 0 && (
        <>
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
    </>
  );
}
