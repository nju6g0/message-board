import { Avatar } from "./Avatar";
import { formatDate } from "@/lib/utils";
import type { Reply } from "@/types";

interface ReplyCardProps {
  reply: Reply;
}

export function ReplyCard({ reply }: ReplyCardProps) {
  return (
    <article className="flex gap-3">
      <Avatar
        src={undefined}
        alt={reply.isAnonymous ? "匿名用戶" : reply.nickname}
        size="md"
      />
      <div className="flex-1 bg-page-bg rounded-xl p-4">
        {/* Header */}
        <div className="flex items-center gap-2 mb-2">
          <span className="text-body font-semibold text-text-primary">
            {reply.isAnonymous ? "匿名用戶" : reply.nickname}
          </span>
          <time className="text-caption text-text-secondary">
            {formatDate(reply.createdAt)}
          </time>
        </div>

        {/* Content */}
        <p className="text-body text-text-primary">{reply.content}</p>
      </div>
    </article>
  );
}
