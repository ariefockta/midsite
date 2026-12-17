"use server";
import { auth } from "@/lib/auth";
import { cookies } from "next/headers";

export interface SessionUser {
  id: string;
  email: string;
}

const TENANT_COOKIE = "midsite_admin_active_tenant";

const SECURE_IN_PROD = process.env.NODE_ENV === "production";

export async function getSessionUser(): Promise<SessionUser | null> {
  const cookieStore = await cookies();
  const session = await auth.api.getSession({
    headers: {
      cookie: cookieStore
        .getAll()
        .map((c) => `${c.name}=${c.value}`)
        .join("; "),
    },
  });
  if (!session) return null;
  return { id: session.user.id, email: session.user.email };
}

export async function setSession(opts: {
  accessToken: string;
  refreshToken: string;
  user: SessionUser;
}): Promise<void> {
  // Better Auth manages session via its own cookie. Kept for compatibility.
}

export async function updateSessionUser(user: SessionUser): Promise<void> {
  // Better Auth manages user data via its own API. Kept for compatibility.
}

export async function clearSession(): Promise<void> {
  const cookieStore = await cookies();
  cookieStore.delete("better-auth.session_token");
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
