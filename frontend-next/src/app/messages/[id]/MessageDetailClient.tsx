"use client";

import { useState } from "react";
import { Send } from "lucide-react";
import { ReplyCard, Avatar } from "@/components";
import { useAuth } from "@/lib/hooks/useAuth";
import { messagesApi } from "@/lib/api";
import type { Message } from "@/lib/api/messages";

interface MessageDetailClientProps {
  initialMessage: Message;
}

export function MessageDetailClient({
  initialMessage,
}: MessageDetailClientProps) {
  const { user, isAuthenticated } = useAuth();
  const [replyContent, setReplyContent] = useState("");
  const [replies, setReplies] = useState(initialMessage.replies || []);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleSubmitReply = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!replyContent.trim()) return;

    setIsSubmitting(true);
    setError(null);

    try {
      const replyData = {
        content: replyContent.trim(),
        nickname: user?.username || "匿名用戶",
        parentId: initialMessage.messageId,
        isAnonymous: !isAuthenticated,
        isPrivate: false,
      };

      console.log("Submitting reply:", replyData);

      const newReply = await messagesApi.createMessage(replyData);

      // 添加新回复到列表
      setReplies([
        ...replies,
        {
          messageId: newReply.messageId,
          content: newReply.content,
          nickname: newReply.nickname,
          isAnonymous: newReply.isAnonymous,
          createdAt: newReply.createdAt,
          userId: newReply.userId,
        },
      ]);

      setReplyContent("");
      console.log("Reply submitted successfully");
    } catch (err) {
      console.error("Failed to submit reply:", err);
      setError(err instanceof Error ? err.message : "發送回覆失敗");
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="mt-8">
      <h2 className="text-h3 text-text-primary mb-4">
        回覆 ({replies.length})
      </h2>

      {/* Error Message */}
      {error && (
        <div className="mb-4 p-4 bg-red-50 border border-red-200 rounded-lg">
          <p className="text-sm text-red-600">錯誤: {error}</p>
        </div>
      )}

      {/* Reply List */}
      <div className="space-y-4 mb-6">
        {replies.length > 0 ? (
          replies.map((reply, index) => (
            <ReplyCard
              key={reply.messageId || index}
              reply={{
                replyId: reply.messageId || `reply-${index}`,
                messageId: initialMessage.messageId,
                nickname: reply.nickname,
                isAnonymous: reply.isAnonymous,
                content: reply.content,
                createdAt: reply.createdAt,
              }}
            />
          ))
        ) : (
          <div className="text-center py-8 text-text-secondary">
            <p>還沒有人回覆這則留言</p>
            <p className="text-sm mt-1">成為第一個回覆的人吧！</p>
          </div>
        )}
      </div>

      {/* Reply Input */}
      <form onSubmit={handleSubmitReply} className="card p-4">
        <div className="flex gap-3">
          <Avatar alt={user?.username || "匿名用戶"} size="md" />
          <div className="flex-1">
            <textarea
              value={replyContent}
              onChange={(e) => setReplyContent(e.target.value)}
              className="textarea-field min-h-[100px] resize-none"
              placeholder={isAuthenticated ? "寫下您的回覆..." : "匿名回覆..."}
              rows={3}
              maxLength={1000}
            />

            {/* Input Footer */}
            <div className="flex justify-between items-center mt-3">
              <div className="flex items-center space-x-4">
                <span className="text-xs text-text-secondary">
                  {replyContent.length}/1000
                </span>
                {!isAuthenticated && (
                  <p className="text-xs text-text-secondary">
                    匿名回覆 |
                    <a
                      href="/login"
                      className="text-primary-green hover:underline ml-1"
                    >
                      登錄
                    </a>
                    後可實名回覆
                  </p>
                )}
              </div>

              <button
                type="submit"
                disabled={!replyContent.trim() || isSubmitting}
                className="btn-primary inline-flex items-center gap-2 disabled:opacity-50 disabled:cursor-not-allowed"
              >
                <Send className="w-4 h-4" />
                {isSubmitting ? "發送中..." : "發送回覆"}
              </button>
            </div>
          </div>
        </div>
      </form>
    </div>
  );
}
