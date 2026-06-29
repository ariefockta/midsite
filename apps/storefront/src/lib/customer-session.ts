// Customer session — cookie-based session for storefront auth
import "server-only";
import { cookies } from "next/headers";
import { createHmac, timingSafeEqual } from "crypto";

export interface CustomerSession {
  id: string;
  email: string;
  name: string;
  tenantId: string;
}

function sessionSecret(): string {
  const configured = process.env.CUSTOMER_SESSION_SECRET;
  if (process.env.NODE_ENV === "production" && !configured) {
    throw new Error("CUSTOMER_SESSION_SECRET wajib dikonfigurasi di production");
  }
  return configured
    || process.env.SA_SESSION_SECRET
    || "local-development-customer-secret-change-me";
}

function encode(customer: CustomerSession): string {
  const payload = Buffer.from(JSON.stringify(customer)).toString("base64url");
  const signature = createHmac("sha256", sessionSecret()).update(payload).digest("base64url");
  return `${payload}.${signature}`;
}

function decode(value: string): CustomerSession | null {
  const [payload, supplied] = value.split(".");
  if (!payload || !supplied) return null;
  const expected = createHmac("sha256", sessionSecret()).update(payload).digest();
  const actual = Buffer.from(supplied, "base64url");
  if (expected.length !== actual.length || !timingSafeEqual(expected, actual)) return null;
  try {
    return JSON.parse(Buffer.from(payload, "base64url").toString("utf8")) as CustomerSession;
  } catch {
    return null;
  }
}

export async function getCustomerSession(): Promise<CustomerSession | null> {
  const store = await cookies();
  const raw = store.get("storefront_customer")?.value;
  if (!raw) return null;
  return decode(raw);
}

export async function setCustomerSession(customer: CustomerSession): Promise<void> {
  const store = await cookies();
  store.set("storefront_customer", encode(customer), {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    maxAge: 60 * 60 * 24 * 30, // 30 days
    path: "/",
  });
}

export async function clearCustomerSession(): Promise<void> {
  const store = await cookies();
  store.delete("storefront_customer");
}
