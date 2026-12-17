// Session helpers untuk admin: simpan token di cookie httpOnly + helper baca.
import "server-only";
import { cookies } from "next/headers";
import { createHmac, timingSafeEqual } from "crypto";

const ACCESS_COOKIE = "midsite_admin_access";
const REFRESH_COOKIE = "midsite_admin_refresh";
const USER_COOKIE = "midsite_admin_user";
// Tenant aktif yang dipilih user dari list membership.
const TENANT_COOKIE = "midsite_admin_active_tenant";

const SECURE_IN_PROD = process.env.NODE_ENV === "production";
const SESSION_SECRET = process.env.ADMIN_SESSION_SECRET || process.env.SA_SESSION_SECRET || "local-development-admin-secret-change-me";

function sign(value: string): string {
  const payload = Buffer.from(value).toString("base64url");
  const signature = createHmac("sha256", SESSION_SECRET).update(payload).digest("base64url");
  return `${payload}.${signature}`;
}

function verify(value: string): string | null {
  const [payload, supplied] = value.split(".");
  if (!payload || !supplied) return null;
  const expected = createHmac("sha256", SESSION_SECRET).update(payload).digest();
  const actual = Buffer.from(supplied, "base64url");
  if (expected.length !== actual.length || !timingSafeEqual(expected, actual)) return null;
  return Buffer.from(payload, "base64url").toString("utf8");
}

export interface SessionUser {
  id: string;
  email: string;
}

export async function setSession(opts: {
  accessToken: string;
  refreshToken: string;
  user: SessionUser;
}): Promise<void> {
  const store = await cookies();
  const baseOpts = {
    httpOnly: true,
    sameSite: "lax" as const,
    secure: SECURE_IN_PROD,
    path: "/",
  };
  // 30 hari access (simpan session lebih lama untuk onboarding flow)
  store.set(ACCESS_COOKIE, opts.accessToken, { ...baseOpts, maxAge: 60 * 60 * 24 * 30 });
  // 30 hari refresh
  store.set(REFRESH_COOKIE, opts.refreshToken, { ...baseOpts, maxAge: 60 * 60 * 24 * 30 });
  store.set(USER_COOKIE, sign(JSON.stringify(opts.user)), { ...baseOpts, maxAge: 60 * 60 * 24 * 30 });
}

export async function updateSessionUser(user: SessionUser): Promise<void> {
  const store = await cookies();
  const accessToken = store.get(ACCESS_COOKIE)?.value;
  const refreshToken = store.get(REFRESH_COOKIE)?.value;
  if (!accessToken || !refreshToken) return;
  await setSession({ accessToken, refreshToken, user });
}

export async function clearSession(): Promise<void> {
  const store = await cookies();
  store.delete(ACCESS_COOKIE);
  store.delete(REFRESH_COOKIE);
  store.delete(USER_COOKIE);
  store.delete(TENANT_COOKIE);
}

export async function getSessionUser(): Promise<SessionUser | null> {
  const store = await cookies();
  const raw = store.get(USER_COOKIE)?.value;
  if (!raw) return null;
  try {
    const verified = verify(raw);
    if (verified) return JSON.parse(verified) as SessionUser;
    // Middleware upgrades legacy JSON cookies in the response. Accept it for
    // this single render so the shell does not disappear during migration.
    if (raw.startsWith("{")) return JSON.parse(raw) as SessionUser;
    return null;
  } catch {
    return null;
  }
}

export async function getAccessToken(): Promise<string | null> {
  const store = await cookies();
  return store.get(ACCESS_COOKIE)?.value ?? null;
}

export async function setActiveTenant(tenantId: string): Promise<void> {
  const store = await cookies();
  store.set(TENANT_COOKIE, sign(tenantId), {
    httpOnly: true,
    sameSite: "lax",
    secure: SECURE_IN_PROD,
    path: "/",
    maxAge: 60 * 60 * 24 * 30,
  });
}

export async function getActiveTenant(): Promise<string | null> {
  const store = await cookies();
  const raw = store.get(TENANT_COOKIE)?.value;
  return raw ? verify(raw) : null;
}
