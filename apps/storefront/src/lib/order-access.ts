import "server-only";

import { createHmac, timingSafeEqual } from "crypto";
import { cookies } from "next/headers";

const COOKIE = "storefront_order_access";
function secret(): string {
  const configured = process.env.ORDER_ACCESS_SECRET;
  if (process.env.NODE_ENV === "production" && !configured) {
    throw new Error("ORDER_ACCESS_SECRET wajib dikonfigurasi di production");
  }
  return configured
    || process.env.CUSTOMER_SESSION_SECRET
    || process.env.SA_SESSION_SECRET
    || "local-development-order-access-secret";
}

function sign(payload: string): string {
  return createHmac("sha256", secret()).update(payload).digest("base64url");
}

function encode(ids: string[]): string {
  const payload = Buffer.from(JSON.stringify(ids.slice(-20))).toString("base64url");
  return `${payload}.${sign(payload)}`;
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
    return Array.isArray(parsed) ? parsed.filter((item): item is string => typeof item === "string") : [];
  } catch {
    return [];
  }
}

export async function grantOrderAccess(orderId: string): Promise<void> {
  const store = await cookies();
  const ids = decode(store.get(COOKIE)?.value);
  if (!ids.includes(orderId)) ids.push(orderId);
  store.set(COOKIE, encode(ids), {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: 60 * 60 * 24 * 7,
  });
}

export async function hasOrderAccess(orderId: string): Promise<boolean> {
  const store = await cookies();
  return decode(store.get(COOKIE)?.value).includes(orderId);
}
