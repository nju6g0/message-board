import { Suspense } from "react";
import { RelatedMessagesContent } from "./RelatedMessagesContent";

export default function RelatedMessagesPage() {
  return (
    <div className="min-h-screen bg-page-bg">
      <main className="max-w-2xl mx-auto px-4 py-8">
        {/* Header */}
        <div className="mb-6">
          <h1 className="text-h2 text-text-primary">與我有關的留言</h1>
          <p className="text-sm text-text-secondary mt-1">
            您發表的留言以及提及您的留言
          </p>
        </div>

        {/* Content */}
        <Suspense fallback={<RelatedMessagesLoadingSkeleton />}>
          <RelatedMessagesContent />
        </Suspense>
      </main>
    </div>
  );
}

// 加載骨架屏組件
function RelatedMessagesLoadingSkeleton() {
  return (
    <div className="space-y-4">
      {Array.from({ length: 5 }).map((_, i) => (
        <div
          key={i}
          className="bg-white rounded-lg border border-stroke p-4 animate-pulse"
        >
          <div className="flex items-start space-x-3">
            <div className="w-10 h-10 bg-gray-200 rounded-full"></div>
            <div className="flex-1 space-y-2">
              <div className="h-4 bg-gray-200 rounded w-1/4"></div>
              <div className="h-4 bg-gray-200 rounded w-3/4"></div>
              <div className="h-4 bg-gray-200 rounded w-1/2"></div>
            </div>
          </div>
        </div>
      ))}
    </div>
  );
}
