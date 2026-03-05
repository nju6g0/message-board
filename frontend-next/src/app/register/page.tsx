import Link from "next/link";
import { RegisterForm } from "@/components";
import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "註冊 - NatureBoard",
  description: "建立您的 NatureBoard 帳號",
};

export default function RegisterPage() {
  return (
    <main className="min-h-screen flex items-center justify-center bg-gray-50">
      <div className="w-full max-w-md p-8 bg-white rounded-lg shadow-md">
        <h2 className="text-2xl font-bold text-center mb-6">註冊帳號</h2>

        <RegisterForm />

        {/* Login Link */}
        <p className="text-center text-body text-text-secondary mt-6">
          已經有帳號？{" "}
          <Link
            href="/login"
            className="text-primary-green font-semibold hover:underline"
          >
            登入帳號
          </Link>
        </p>
      </div>
    </main>
  );
}
