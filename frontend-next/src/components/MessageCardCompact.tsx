import Link from "next/link";
import { Avatar } from "./Avatar";
import { formatDate, truncateText } from "@/lib/utils";
import type { Message } from "@/types";

interface MessageCardCompactProps {
  message: Message;
}

export function MessageCardCompact({ message }: MessageCardCompactProps) {
  return (
    <Link href={`/messages/${message.messageId}`} className="block">
      <article className="card p-5 hover:shadow-card transition-shadow duration-200 cursor-pointer">
        {/* Header: Avatar + Author + Time */}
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
