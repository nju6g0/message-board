import { Avatar } from "./Avatar";
import { formatDate } from "@/lib/utils";
import type { Message } from "@/types";

interface MessageCardFullProps {
  message: Message;
}

export function MessageCardFull({ message }: MessageCardFullProps) {
  return (
    <article className="card p-6">
      {/* Header: Avatar + Author + Time */}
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
