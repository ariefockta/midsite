import "server-only";

import { createHmac, timingSafeEqual } from "node:crypto";

export const SUPERADMIN_COOKIE = "sa_session";
const MAX_AGE_SECONDS = 60 * 60 * 12;

function secret(): string {
  const value = process.env.SA_SESSION_SECRET;
  if (process.env.NODE_ENV === "production" && (!value || value.length < 32)) {
    throw new Error("SA_SESSION_SECRET minimal 32 karakter wajib dikonfigurasi");
  }
  return value || "local-development-superadmin-secret-change-me";
}

function signature(payload: string): string {
  return createHmac("sha256", secret()).update(payload).digest("base64url");
}

export function createSuperadminSession(username: string): string {
  const payload = Buffer.from(JSON.stringify({
    username,
    exp: Math.floor(Date.now() / 1000) + MAX_AGE_SECONDS,
  })).toString("base64url");
  return `${payload}.${signature(payload)}`;
}

export function verifySuperadminSession(token: string | undefined): boolean {
  if (!token) return false;
  const [payload, supplied] = token.split(".");
  if (!payload || !supplied) return false;
  const expected = signature(payload);
  const a = Buffer.from(supplied);
  const b = Buffer.from(expected);
  if (a.length !== b.length || !timingSafeEqual(a, b)) return false;
  try {
    const data = JSON.parse(Buffer.from(payload, "base64url").toString("utf8")) as { exp?: number; username?: string };
    const expectedUsername = process.env.SA_USERNAME ?? "admin";
    return typeof data.exp === "number"
      && data.exp > Math.floor(Date.now() / 1000)
      && data.username === expectedUsername;
  } catch {
    return false;
  }
}

export const superadminCookieMaxAge = MAX_AGE_SECONDS;

export async function getSuperadminSession(): Promise<{ username: string } | null> {
  const { cookies } = await import("next/headers");
  const cookieStore = await cookies();
  const token = cookieStore.get(SUPERADMIN_COOKIE)?.value;
  if (!token) return null;
  const [payload] = token.split(".");
  if (!payload) return null;
  if (!verifySuperadminSession(token)) return null;
  try {
    const data = JSON.parse(Buffer.from(payload, "base64url").toString("utf8")) as { username?: string };
    if (!data.username) return null;
    return { username: data.username };
  } catch {
    return null;
  }
}
