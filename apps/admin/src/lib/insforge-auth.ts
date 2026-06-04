// Insforge Auth client — endpoint verified working:
// POST /api/auth/sessions → login
// POST /api/auth/users → signup

import "server-only";

const INSFORGE_URL = process.env.INSFORGE_URL ?? "http://localhost:7130";

export interface AuthSession {
  accessToken: string;
  refreshToken: string;
  user: {
    id: string;
    email: string;
  };
}

export async function signIn(email: string, password: string): Promise<AuthSession> {
  const res = await fetch(`${INSFORGE_URL}/api/auth/sessions`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ email, password }),
    cache: "no-store",
  });
  const data = await res.json();
  if (!res.ok) {
    throw new Error(data?.message ?? `Login gagal (${res.status})`);
  }
  return {
    accessToken: data.accessToken,
    refreshToken: data.csrfToken ?? "",
    user: { id: data.user.id, email: data.user.email },
  };
}

export async function signUp(email: string, password: string): Promise<AuthSession> {
  const res = await fetch(`${INSFORGE_URL}/api/auth/users`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ email, password }),
    cache: "no-store",
  });
  const data = await res.json();
  if (!res.ok) {
    throw new Error(data?.message ?? `Registrasi gagal (${res.status})`);
  }
  return {
    accessToken: data.accessToken ?? "",
    refreshToken: data.csrfToken ?? "",
    user: { id: data.user.id, email: data.user.email },
  };
}
