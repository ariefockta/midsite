import "server-only";

import { cookies } from "next/headers";
import { decode, encode } from "@/lib/order-access-token";

const COOKIE = "storefront_order_access";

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
