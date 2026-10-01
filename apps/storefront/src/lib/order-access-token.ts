// Pure, unit-testable core of the storefront order-access token.
//
// This module holds the HMAC-SHA256 signing/verification logic that gates
// which orders a browser may view (anti-IDOR). It has NO Next.js / cookie
// dependency so the security properties can be tested directly. The
// cookie-bound public API lives in order-access.ts and imports from here.

import { createHmac, timingSafeEqual } from "crypto";

// Maximum number of order ids retained in a single access token. Older ids
// beyond this cap are dropped (see encode()).
export const MAX_ORDER_IDS = 20;

export function secret(): string {
  const configured = process.env.ORDER_ACCESS_SECRET;
  if (process.env.NODE_ENV === "production" && !configured) {
    throw new Error("ORDER_ACCESS_SECRET wajib dikonfigurasi di production");
  }
  return configured
    || process.env.CUSTOMER_SESSION_SECRET
    || process.env.SA_SESSION_SECRET
    || "local-development-order-access-secret";
}

export function sign(payload: string): string {
  return createHmac("sha256", secret()).update(payload).digest("base64url");
}

export function encode(ids: string[]): string {
  const payload = Buffer.from(JSON.stringify(ids.slice(-MAX_ORDER_IDS))).toString("base64url");
  return `${payload}.${sign(payload)}`;
}

export function decode(value: string | undefined): string[] {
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
