import type { Metadata } from "next";
import ReduxProvider from "@/lib/ReduxProvider";
import { NotificationSystem, ConditionalNavbar } from "@/components";
import "./globals.css";

export const metadata: Metadata = {
  title: "NatureBoard - 自然優雅的留言空間",
  description: "一個溫暖舒適的留言板網站",
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="zh-TW">
      <body className="min-h-screen">
        <ReduxProvider>
          <ConditionalNavbar />
          {children}
          <NotificationSystem />
        </ReduxProvider>
      </body>
    </html>
  );
}
