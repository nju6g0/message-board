import Link from "next/link";
import { LoginForm } from "@/components";
import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "登入 - NatureBoard",
  description: "登入您的 NatureBoard 帳號",
};

export default function LoginPage() {
  return (
    <main className="min-h-screen flex items-center justify-center bg-gray-50">
      <div className="w-full max-w-md p-8 bg-white rounded-lg shadow-md">
        <h2 className="text-2xl font-bold text-center mb-6">登入帳號</h2>

        <LoginForm />

        {/* Register Link */}
        <p className="text-center text-body text-text-secondary mt-6">
          還沒有帳號？{" "}
          <Link
            href="/register"
            className="text-primary-green font-semibold hover:underline"
          >
            註冊帳號
          </Link>
        </p>
      </div>
    </main>
  );
}
