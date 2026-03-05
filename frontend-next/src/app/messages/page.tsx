import { Suspense } from "react";
import { MessagesClient } from "./MessagesClient";
import type { MessagesResponse } from "@/lib/api/messages";

interface MessagesPageProps {
  searchParams: {
    page?: string;
  };
}

const PAGE_SIZE = 5; // 每頁顯示的消息數量
// 服务器端數據獲取函數 - 使用 ISG (不包含個人化數據)
async function getMessages(
  page: number = 1,
  limit: number = PAGE_SIZE,
): Promise<MessagesResponse> {
  console.log("Fetching messages for page:", page, "limit:", limit);

  const params = new URLSearchParams();
  params.append("page", page.toString());
  params.append("limit", limit.toString());
  params.append("includeReplies", "true");

  const url = `${process.env.API_BASE_URL || "http://localhost:3050/api"}/messages?${params.toString()}`;

  const response = await fetch(url, {
    // ISG 配置：每5分鐘重新驗證一次
    next: { revalidate: 300 },
    headers: {
      "Content-Type": "application/json",
    },
  });

  if (!response.ok) {
    // 如果獲取失敗，返回空數據而不是拋出錯誤
    console.error(
      "Failed to fetch messages:",
      response.status,
      response.statusText,
    );
    return {
      messages: [],
      pagination: {
        currentPage: page,
        totalPages: 1,
        totalCount: 0,
        limit: limit,
      },
    };
  }

  return response.json();
}

// ISG 服务器组件
export default async function MessagesPage({
  searchParams,
}: MessagesPageProps) {
  const currentPage = Math.max(1, parseInt(searchParams.page || "1", 10));
  const messagesPerPage = PAGE_SIZE;

  // 在服务器端獲取數據，支持 ISG
  const messagesData = await getMessages(currentPage, messagesPerPage);

  return (
    <div className="min-h-screen bg-page-bg">
      <main className="max-w-2xl mx-auto px-4 py-8">
        {/* Header */}
        <div className="flex items-center justify-between mb-6">
          <div>
            <h1 className="text-h2 text-text-primary">留言板</h1>
            {messagesData.pagination.totalCount > 0 && (
              <p className="text-sm text-text-secondary mt-1">
                共 {messagesData.pagination.totalCount} 則留言
              </p>
            )}
          </div>
        </div>

        {/* 使用 Suspense 包裝客戶端交互組件 */}
        <Suspense fallback={<MessagesLoadingSkeleton />}>
          <MessagesClient initialData={messagesData} />
        </Suspense>
      </main>
    </div>
  );
}

// 加載骨架屏組件
function MessagesLoadingSkeleton() {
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

// 生成靜態參數 - Next.js 13+ App Router 中對於有 searchParams 的頁面不需要 generateStaticParams
// ISG 會在運行時根據需要生成頁面
// export async function generateStaticParams() {
//   // 預生成前5頁的靜態頁面
//   return [
//     { searchParams: {} }, // 默認第1頁
//     { searchParams: { page: "2" } },
//     { searchParams: { page: "3" } },
//     { searchParams: { page: "4" } },
//     { searchParams: { page: "5" } },
//   ];
// }
