import Link from "next/link";
import { ArrowLeft, MessageCircle } from "lucide-react";

export default function NotFound() {
  return (
    <div className="min-h-screen bg-page-bg flex items-center justify-center">
      <div className="max-w-md mx-auto px-4 text-center">
        <div className="mb-6">
          <MessageCircle className="w-16 h-16 text-text-secondary mx-auto mb-4" />
          <h1 className="text-h2 text-text-primary mb-2">留言不存在</h1>
          <p className="text-body text-text-secondary">
            抱歉，您查找的留言可能已被刪除或不存在。
          </p>
        </div>

        <div className="space-y-3">
          <Link
            href="/messages"
            className="btn-primary inline-flex items-center gap-2 w-full justify-center"
          >
            <ArrowLeft className="w-4 h-4" />
            返回留言列表
          </Link>

          <Link
            href="/"
            className="btn-secondary inline-flex items-center gap-2 w-full justify-center"
          >
            回到首頁
          </Link>
        </div>
      </div>
    </div>
  );
}
