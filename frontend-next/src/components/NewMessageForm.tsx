"use client";

import { useState } from "react";
import { useAuth } from "@/lib/hooks/useAuth";

interface NewMessageFormProps {
  onSubmit: (data: {
    content: string;
    nickname: string;
    isAnonymous: boolean;
  }) => Promise<void>;
  onCancel: () => void;
  isSubmitting: boolean;
}

export function NewMessageForm({
  onSubmit,
  onCancel,
  isSubmitting,
}: NewMessageFormProps) {
  const { isAuthenticated, user } = useAuth();
  const [content, setContent] = useState("");
  const [nickname, setNickname] = useState("");
  const [isAnonymous, setIsAnonymous] = useState(!isAuthenticated);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!content.trim()) return;

    // 如果未登入，強制為匿名
    const finalIsAnonymous = !isAuthenticated ? true : isAnonymous;
    // 如果未登入或選擇匿名，使用輸入的 nickname，否則使用用戶名
    const finalNickname =
      !isAuthenticated || finalIsAnonymous
        ? nickname.trim() || "匿名用戶"
        : user?.username || "未知用戶";

    await onSubmit({
      content: content.trim(),
      nickname: finalNickname,
      isAnonymous: finalIsAnonymous,
    });
  };

  return (
    <div className="bg-white rounded-lg border border-stroke p-6 mb-6">
      <h3 className="text-lg font-medium text-text-primary mb-4">發表新留言</h3>

      <form onSubmit={handleSubmit} className="space-y-4">
        {/* 內容輸入 */}
        <div>
          <label
            htmlFor="content"
            className="block text-sm font-medium text-text-primary mb-2"
          >
            留言內容 *
          </label>
          <textarea
            id="content"
            value={content}
            onChange={(e) => setContent(e.target.value)}
            placeholder="請輸入您的留言..."
            className="w-full px-3 py-2 min-h-[100px] border border-stroke rounded-md focus:outline-none focus:ring-2 focus:ring-primary-green focus:border-transparent resize-vertical"
            disabled={isSubmitting}
            required
          />
        </div>

        {/* 身份選項 */}
        {isAuthenticated ? (
          <div className="space-y-3">
            <div className="flex items-center space-x-4">
              <label className="flex items-center">
                <input
                  type="radio"
                  name="identity"
                  checked={!isAnonymous}
                  onChange={() => setIsAnonymous(false)}
                  className="mr-2"
                  disabled={isSubmitting}
                />
                <span className="text-sm text-text-primary">
                  實名發表 ({user?.username})
                </span>
              </label>
              <label className="flex items-center">
                <input
                  type="radio"
                  name="identity"
                  checked={isAnonymous}
                  onChange={() => setIsAnonymous(true)}
                  className="mr-2"
                  disabled={isSubmitting}
                />
                <span className="text-sm text-text-primary">匿名發表</span>
              </label>
            </div>

            {/* 匿名時的暱稱輸入 */}
            {isAnonymous && (
              <div>
                <input
                  type="text"
                  value={nickname}
                  onChange={(e) => setNickname(e.target.value)}
                  placeholder="匿名暱稱（可選，預設為「匿名用戶」）"
                  className="w-full px-3 py-2 border border-stroke rounded-md focus:outline-none focus:ring-2 focus:ring-primary-green focus:border-transparent"
                  disabled={isSubmitting}
                />
              </div>
            )}
          </div>
        ) : (
          <div className="space-y-3">
            <p className="text-sm text-text-secondary">
              您尚未登入，將以匿名身份發表留言
            </p>
            <div>
              <input
                type="text"
                value={nickname}
                onChange={(e) => setNickname(e.target.value)}
                placeholder="匿名暱稱（可選，預設為「匿名用戶」）"
                className="w-full px-3 py-2 border border-stroke rounded-md focus:outline-none focus:ring-2 focus:ring-primary-green focus:border-transparent"
                disabled={isSubmitting}
              />
            </div>
            <p className="text-xs text-text-secondary">
              想要實名發表？
              <a
                href="/login"
                className="text-primary-green hover:underline ml-1"
              >
                點此登入
              </a>
            </p>
          </div>
        )}

        {/* 按鈕組 */}
        <div className="flex justify-end space-x-3 pt-2">
          <button
            type="button"
            onClick={onCancel}
            className="px-4 py-2 text-sm border border-stroke text-text-secondary hover:bg-gray-50 rounded-md transition-colors"
            disabled={isSubmitting}
          >
            取消
          </button>
          <button
            type="submit"
            disabled={!content.trim() || isSubmitting}
            className="btn-primary disabled:opacity-50 disabled:cursor-not-allowed"
          >
            {isSubmitting ? (
              <>
                <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin inline-block mr-2"></div>
                發表中...
              </>
            ) : (
              "發表留言"
            )}
          </button>
        </div>
      </form>
    </div>
  );
}
