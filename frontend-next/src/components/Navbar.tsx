"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { Avatar } from "./Avatar";
import { useAuth } from "@/lib/hooks/useAuth";

export function Navbar() {
  // const [mounted, setMounted] = useState(false);
  // useEffect(() => {
  //   setMounted(true);
  // }, []);

  // if (!mounted) return null;

  const { user, isAuthenticated, logout } = useAuth();

  return (
    <nav className="w-full h-[72px] bg-card-surface shadow-subtle px-6 flex items-center justify-between">
      {/* Logo Area */}
      <Link href="/messages" className="flex items-center gap-3">
        <div className="w-10 h-10 rounded-full bg-primary-green flex items-center justify-center">
          <span className="text-white font-bold text-lg">N</span>
        </div>
        <span className="text-h3 text-text-primary">NatureBoard</span>
      </Link>

      {/* User Area */}
      {isAuthenticated && user ? (
        <div className="flex items-center gap-3">
          <span className="text-body text-text-secondary">{user.username}</span>
          <Link href="/profile" className="hover:opacity-80 transition-opacity">
            <Avatar src={undefined} alt={user.username} size="md" />
          </Link>
          <button
            onClick={() => logout()}
            className="ml-2 text-sm text-text-secondary hover:text-primary-green transition-colors"
          >
            登出
          </button>
        </div>
      ) : (
        <Link
          href="/login"
          className="text-body text-primary-green font-semibold"
        >
          登入
        </Link>
      )}
    </nav>
  );
}
