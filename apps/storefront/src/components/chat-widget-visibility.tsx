"use client";

import { usePathname } from "next/navigation";
import { ChatWidget } from "./chat-widget";

const HIDDEN_PATHS = ["/auth"];

export function ChatWidgetVisibility() {
  const pathname = usePathname();
  if (HIDDEN_PATHS.some((path) => pathname === path || pathname.startsWith(`${path}/`))) return null;
  return <ChatWidget />;
}
