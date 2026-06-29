import "server-only";

import { createHmac, timingSafeEqual } from "crypto";
import { cookies } from "next/headers";

const COOKIE = "storefront_chat_access";
function secret(): string {
  const configured = process.env.CUSTOMER_SESSION_SECRET;
  if (process.env.NODE_ENV === "production" && !configured) {
    throw new Error("CUSTOMER_SESSION_SECRET wajib dikonfigurasi di production");
  }
  return configured
    || process.env.ORDER_ACCESS_SECRET
    || "local-development-chat-access-secret";
}

function sign(payload: string): string {
  return createHmac("sha256", secret()).update(payload).digest("base64url");
}

function decode(value: string | undefined): string[] {
  if (!value) return [];
  const [payload, supplied] = value.split(".");
  if (!payload || !supplied) return [];
  const expected = Buffer.from(sign(payload));
  const actual = Buffer.from(supplied);
  if (expected.length !== actual.length || !timingSafeEqual(expected, actual)) return [];
  try {
    const parsed = JSON.parse(Buffer.from(payload, "base64url").toString("utf8"));
    return Array.isArray(parsed)
      ? parsed.filter((item): item is string => typeof item === "string")
      : [];
  } catch {
    return [];
  }
}

export async function grantChatAccess(conversationId: string): Promise<void> {
  const store = await cookies();
  const ids = decode(store.get(COOKIE)?.value);
  if (!ids.includes(conversationId)) ids.push(conversationId);
  const payload = Buffer.from(JSON.stringify(ids.slice(-10))).toString("base64url");
  store.set(COOKIE, `${payload}.${sign(payload)}`, {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: 60 * 60 * 24 * 30,
  });
}

export async function hasChatAccess(conversationId: string): Promise<boolean> {
  const store = await cookies();
  return decode(store.get(COOKIE)?.value).includes(conversationId);
}
