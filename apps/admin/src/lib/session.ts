// Session helpers untuk admin: simpan token di cookie httpOnly + helper baca.
import "server-only";
import { cookies } from "next/headers";

const ACCESS_COOKIE = "midsite_admin_access";
const REFRESH_COOKIE = "midsite_admin_refresh";
const USER_COOKIE = "midsite_admin_user";
// Tenant aktif yang dipilih user dari list membership.
const TENANT_COOKIE = "midsite_admin_active_tenant";

const SECURE_IN_PROD = process.env.NODE_ENV === "production";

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
  // 15 menit access (sesuai design Section Security)
  store.set(ACCESS_COOKIE, opts.accessToken, { ...baseOpts, maxAge: 15 * 60 });
  // 30 hari refresh
  store.set(REFRESH_COOKIE, opts.refreshToken, { ...baseOpts, maxAge: 60 * 60 * 24 * 30 });
  store.set(USER_COOKIE, JSON.stringify(opts.user), { ...baseOpts, maxAge: 60 * 60 * 24 * 30 });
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
    return JSON.parse(raw) as SessionUser;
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
  store.set(TENANT_COOKIE, tenantId, {
    httpOnly: true,
    sameSite: "lax",
    secure: SECURE_IN_PROD,
    path: "/",
    maxAge: 60 * 60 * 24 * 30,
  });
}

export async function getActiveTenant(): Promise<string | null> {
  const store = await cookies();
  return store.get(TENANT_COOKIE)?.value ?? null;
}
