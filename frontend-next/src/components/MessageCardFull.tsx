"use client";

import { useState, useEffect } from "react";
import { Avatar } from "./Avatar";
import { formatDate } from "@/lib/utils";
import { useAuth } from "@/lib/hooks/useAuth";
import { useNotifications } from "@/lib/hooks/useNotifications";
import { bookmarksApi } from "@/lib/api";
import type { Message } from "@/types";

interface MessageCardFullProps {
  message: Message;
}

export function MessageCardFull({ message }: MessageCardFullProps) {
  const { isAuthenticated } = useAuth();
  const { showSuccess, showError } = useNotifications();
  const [isBookmarked, setIsBookmarked] = useState(false);
  const [isBookmarkLoading, setIsBookmarkLoading] = useState(false);

  // 當 message.isBookmarked 變化時，更新本地狀態
  useEffect(() => {
    if (message.isBookmarked !== undefined) {
      setIsBookmarked(message.isBookmarked);
    }
  }, [message.isBookmarked, message.messageId]); // 加入 messageId 依賴確保不同訊息時重置狀態

  // 處理收藏/取消收藏
  const handleBookmarkClick = async () => {
    if (!isAuthenticated) {
      return;
    }

    try {
      setIsBookmarkLoading(true);

      if (isBookmarked) {
        await bookmarksApi.removeBookmark(message.messageId);
        setIsBookmarked(false);
        showSuccess("已取消收藏");
      } else {
        await bookmarksApi.addBookmark(message.messageId);
        setIsBookmarked(true);
        showSuccess("已添加收藏");
      }
    } catch (err) {
      console.error("Bookmark operation failed:", err);
      showError(err instanceof Error ? err.message : "操作失敗");
    } finally {
      setIsBookmarkLoading(false);
    }
  };
  return (
    <article className="card p-6">
      {/* Header: Avatar + Author + Time + Bookmark */}
      <div className="flex items-center gap-4 mb-4">
        <Avatar
          src={undefined}
          alt={message.isAnonymous ? "匿名用戶" : message.nickname}
          size="xl"
        />
        <div className="flex-1 min-w-0">
          <h2 className="text-h3 text-text-primary">
            {message.isAnonymous ? "匿名用戶" : message.nickname}
          </h2>
          <time className="text-body text-text-secondary">
            {formatDate(message.createdAt)}
          </time>
        </div>

        {/* 收藏按鈕 - 只對已登入用戶顯示 */}
        {isAuthenticated && (
          <button
            onClick={handleBookmarkClick}
            disabled={isBookmarkLoading}
            className="flex-shrink-0 px-4 py-2 rounded-md border border-stroke hover:bg-gray-50 transition-colors disabled:opacity-50 disabled:cursor-not-allowed flex items-center gap-2"
          >
            {isBookmarkLoading ? (
              <div className="w-4 h-4 border-2 border-gray-300 border-t-primary-green rounded-full animate-spin"></div>
            ) : (
              <svg
                className={`w-4 h-4 transition-colors ${
                  isBookmarked
                    ? "text-yellow-500 fill-current"
                    : "text-gray-400"
                }`}
                fill={isBookmarked ? "currentColor" : "none"}
                stroke="currentColor"
                viewBox="0 0 24 24"
              >
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  strokeWidth={2}
                  d="M11.049 2.927c.3-.921 1.603-.921 1.902 0l1.519 4.674a1 1 0 00.95.69h4.915c.969 0 1.371 1.24.588 1.81l-3.976 2.888a1 1 0 00-.363 1.118l1.518 4.674c.3.922-.755 1.688-1.538 1.118l-3.976-2.888a1 1 0 00-1.176 0l-3.976 2.888c-.783.57-1.838-.197-1.538-1.118l1.518-4.674a1 1 0 00-.363-1.118l-3.976-2.888c-.784-.57-.38-1.81.588-1.81h4.914a1 1 0 00.951-.69l1.519-4.674z"
                />
              </svg>
            )}
            <span className="text-sm">{isBookmarked ? "已收藏" : "收藏"}</span>
          </button>
        )}
      </div>

      {/* Divider */}
      <div className="h-px bg-text-secondary/20 mb-4" />

      {/* Full Content */}
      <div className="text-body text-text-primary leading-relaxed whitespace-pre-wrap">
        {message.content}
      </div>
    </article>
  );
}
