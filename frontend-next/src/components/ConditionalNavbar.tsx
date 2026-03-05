"use client";

// import dynamic from "next/dynamic";
import { usePathname } from "next/navigation";
import { Navbar } from "./Navbar";
// const Navbar = dynamic(() => import("./Navbar"), {
//   ssr: false,
// });

const ConditionalNavbar = () => {
  const pathname = usePathname();

  // 不顯示 Navbar 的頁面路徑
  const hideNavbarPaths = ["/login", "/register", "/"];

  // 如果當前路徑在隱藏列表中，不顯示 Navbar
  if (hideNavbarPaths.includes(pathname)) {
    return null;
  }

  return <Navbar />;
};

export default ConditionalNavbar;
