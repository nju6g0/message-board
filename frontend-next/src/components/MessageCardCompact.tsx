"use client";

import { useState, useEffect } from "react";
import Link from "next/link";
import { Avatar } from "./Avatar";
import { formatDate, truncateText } from "@/lib/utils";
import { useAuth } from "@/lib/hooks/useAuth";
import { useNotifications } from "@/lib/hooks/useNotifications";
import { bookmarksApi } from "@/lib/api";
import type { Message } from "@/types";

interface MessageCardCompactProps {
  message: Message;
}

export function MessageCardCompact({ message }: MessageCardCompactProps) {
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
  const handleBookmarkClick = async (e: React.MouseEvent) => {
    e.preventDefault(); // 阻止 Link 的導航
    e.stopPropagation();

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
    <Link href={`/messages/${message.messageId}`} className="block">
      <article className="card p-5 hover:shadow-card transition-shadow duration-200 cursor-pointer">
        {/* Header: Avatar + Author + Time + Bookmark */}
        <div className="flex items-center gap-3 mb-3">
          <Avatar
            src={undefined}
            alt={message.isAnonymous ? "匿名用戶" : message.nickname}
            size="md"
          />
          <div className="flex-1 min-w-0">
            <h3 className="text-body font-semibold text-text-primary truncate">
              {message.isAnonymous ? "匿名用戶" : message.nickname}
            </h3>
            <time className="text-caption text-text-secondary">
              {formatDate(message.createdAt)}
            </time>
          </div>

          {/* 收藏按鈕 - 只對已登入用戶顯示 */}
          {isAuthenticated && (
            <button
              onClick={handleBookmarkClick}
              disabled={isBookmarkLoading}
              className="flex-shrink-0 p-2 rounded-full hover:bg-gray-100 transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
              title={isBookmarked ? "取消收藏" : "收藏留言"}
            >
              {isBookmarkLoading ? (
                <div className="w-5 h-5 border-2 border-gray-300 border-t-primary-green rounded-full animate-spin"></div>
              ) : (
                <svg
                  className={`w-5 h-5 transition-colors ${
                    isBookmarked
                      ? "text-yellow-500 fill-current"
                      : "text-gray-400 hover:text-yellow-500"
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
            </button>
          )}
        </div>

        {/* Content Preview */}
        <p className="text-body text-text-primary line-clamp-3 mb-3">
          {truncateText(message.content, 3)}
        </p>

        {/* Latest Reply Preview */}
        {message.replies && message.replies.length > 0 && (
          <div className="mt-3 pl-3 border-l-2 border-gray-200 bg-gray-50 rounded-r-md p-2">
            <div className="flex items-center gap-2 mb-1">
              <Avatar
                src={undefined}
                alt={
                  message.replies[0].isAnonymous
                    ? "匿名用戶"
                    : message.replies[0].nickname
                }
                size="sm"
              />
              <span className="text-xs text-text-secondary">
                {message.replies[0].isAnonymous
                  ? "匿名用戶"
                  : message.replies[0].nickname}
              </span>
            </div>
            <p className="text-sm text-text-primary line-clamp-2">
              {truncateText(message.replies[0].content, 2)}
            </p>
          </div>
        )}

        {/* Reply Count */}
        <div className="mt-3 flex items-center justify-between">
          <p className="text-xs text-gray-500">
            {(message.replyCount ?? 0) > 0
              ? `共有 ${message.replyCount} 則回覆`
              : "還沒有人回覆喔，快來留言吧！"}
          </p>
          {(message.replyCount ?? 0) > 0 && (
            <span className="text-xs text-primary-green">查看全部 →</span>
          )}
        </div>
      </article>
    </Link>
  );
}
