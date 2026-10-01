// Custom PostgreSQL auth — replaces Insforge BaaS
import "server-only";
import { createHash, randomBytes } from "crypto";

const POSTGREST_URL = process.env.POSTGREST_URL ?? "http://localhost:5430";
const SERVICE_KEY = process.env.INSFORGE_SERVICE_KEY ?? "";

function svcHeaders(): HeadersInit {
  return {
    "Content-Type": "application/json",
    ...(SERVICE_KEY ? { Authorization: `Bearer ${SERVICE_KEY}` } : {}),
    Prefer: "return=representation",
  };
}

function hashPassword(password: string): string {
  return createHash("sha256").update(password).digest("hex");
}

export interface AuthSession {
  accessToken: string;
  refreshToken: string;
  user: {
    id: string;
    email: string;
  };
}

export async function signUp(email: string, password: string): Promise<AuthSession> {
  const passwordHash = hashPassword(password);

  const res = await fetch(`${POSTGREST_URL}/platform_user`, {
    method: "POST",
    headers: { ...svcHeaders(), Prefer: "return=representation" },
    body: JSON.stringify({ email, password_hash: passwordHash }),
  });

  if (!res.ok) {
    const text = await res.text();
    if (text.includes("duplicate") || text.includes("unique")) {
      throw new Error("Email sudah terdaftar.");
    }
    throw new Error(`Registrasi gagal (${res.status})`);
  }

  const [user] = await res.json();
  // ponytail: accessToken = user id (session is cookie-based, JWT not needed)
  return {
    accessToken: user.id,
    refreshToken: randomBytes(32).toString("hex"),
    user: { id: user.id, email: user.email },
  };
}

export async function signIn(email: string, password: string): Promise<AuthSession> {
  const res = await fetch(
    `${POSTGREST_URL}/platform_user?email=eq.${encodeURIComponent(email)}&limit=1`,
    { headers: svcHeaders(), cache: "no-store" },
  );

  if (!res.ok) throw new Error(`Login gagal (${res.status})`);
  const rows = await res.json();
  if (!rows || rows.length === 0) throw new Error("Email atau password salah.");

  const user = rows[0];
  const inputHash = hashPassword(password);
  if (inputHash !== user.password_hash) {
    throw new Error("Email atau password salah.");
  }

  return {
    accessToken: user.id,
    refreshToken: randomBytes(32).toString("hex"),
    user: { id: user.id, email: user.email },
  };
}
