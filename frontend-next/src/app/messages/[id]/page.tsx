import { Suspense } from "react";
import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import { MessageDetailClient } from "./MessageDetailClient";
import type { Message } from "@/lib/api/messages";
import { notFound } from "next/navigation";

interface MessageDetailPageProps {
  params: {
    id: string;
  };
}

// 服务器端数据获取函数 - 使用 ISR (不包含個人化數據)
async function getMessage(messageId: string): Promise<Message | null> {
  try {
    console.log("Fetching message:", messageId);

    const response = await fetch(
      `${process.env.API_BASE_URL || "http://localhost:3050/api"}/messages/${messageId}`,
      {
        // ISR 配置：每5分钟重新验证一次
        next: { revalidate: 300 },
        headers: {
          "Content-Type": "application/json",
        },
      },
    );

    if (!response.ok) {
      if (response.status === 404) {
        return null;
      }
      throw new Error(`Failed to fetch message: ${response.status}`);
    }

    return response.json();
  } catch (error) {
    console.error("Error fetching message:", error);
    return null;
  }
}

// ISG 服务器组件
export default async function MessageDetailPage({
  params,
}: MessageDetailPageProps) {
  const messageId = params.id;

  console.log("MessageDetailPage rendering for ID:", messageId);

  // 在服务器端获取数据，支持 ISR
  const message = await getMessage(messageId);

  // 如果留言不存在，显示 404
  if (!message) {
    notFound();
  }
  return (
    <div className="min-h-screen bg-page-bg">
      <main className="max-w-2xl mx-auto px-4 py-8">
        {/* Back Button */}
        <Link
          href="/messages"
          className="inline-flex items-center gap-2 text-body text-text-secondary hover:text-primary-green transition-colors mb-6"
        >
          <ArrowLeft className="w-5 h-5" />
          返回留言列表
        </Link>

        {/* Main Message and Replies */}
        <Suspense fallback={<MessageDetailLoadingSkeleton />}>
          <MessageDetailClient initialMessage={message} />
        </Suspense>
      </main>
    </div>
  );
}

// 留言詳情加载骨架屏组件
function MessageDetailLoadingSkeleton() {
  return (
    <div className="space-y-6">
      {/* Message Card Skeleton */}
      <div className="card p-6 animate-pulse">
        <div className="flex items-center gap-4 mb-4">
          <div className="w-12 h-12 bg-gray-200 rounded-full"></div>
          <div className="flex-1 space-y-2">
            <div className="h-6 bg-gray-200 rounded w-1/4"></div>
            <div className="h-4 bg-gray-200 rounded w-1/3"></div>
          </div>
        </div>
        <div className="space-y-3">
          <div className="h-4 bg-gray-200 rounded w-full"></div>
          <div className="h-4 bg-gray-200 rounded w-3/4"></div>
          <div className="h-4 bg-gray-200 rounded w-1/2"></div>
        </div>
      </div>

      {/* Replies Skeleton */}
      <div className="space-y-4">
        <div className="h-6 bg-gray-200 rounded w-32 animate-pulse"></div>
        {Array.from({ length: 3 }).map((_, i) => (
          <div key={i} className="card p-4 animate-pulse">
            <div className="flex items-start space-x-3">
              <div className="w-10 h-10 bg-gray-200 rounded-full"></div>
              <div className="flex-1 space-y-2">
                <div className="h-4 bg-gray-200 rounded w-1/4"></div>
                <div className="h-4 bg-gray-200 rounded w-3/4"></div>
              </div>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
  return (
    <div className="mt-8">
      <div className="h-6 bg-gray-200 rounded w-32 mb-4 animate-pulse"></div>
      <div className="space-y-4">
        {Array.from({ length: 3 }).map((_, i) => (
          <div key={i} className="card p-4 animate-pulse">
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
    </div>
  );
}

// 预生成静态参数 - 为热门留言生成静态页面
export async function generateStaticParams() {
  try {
    // 获取前几页的热门留言 ID
    const response = await fetch(
      `${process.env.API_BASE_URL || "http://localhost:3050/api"}/messages?page=1&limit=10&includeReplies=false`,
      { next: { revalidate: 3600 } }, // 1小时缓存
    );

    if (!response.ok) {
      return [];
    }

    const data = await response.json();

    // 返回消息 ID 列表用于预生成
    return data.messages.slice(0, 5).map((message: any) => ({
      id: message.messageId,
    }));
  } catch (error) {
    console.error("Error generating static params:", error);
    return [];
  }
}
