import { redirect } from "next/navigation";

export default function HomePage() {
  // 直接跳转到留言版，支持匿名访问
  redirect("/messages");
}
