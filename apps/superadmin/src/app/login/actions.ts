"use server";

import { cookies } from "next/headers";
import { redirect } from "next/navigation";

const SA_USERNAME = process.env.SA_USERNAME ?? "admin";
const SA_PASSWORD = process.env.SA_PASSWORD ?? "midsite2024!";
const POSTGREST_URL = process.env.POSTGREST_URL ?? "http://localhost:5430";

export async function loginAction(formData: FormData): Promise<{ ok: boolean; error?: string }> {
  const username = String(formData.get("username") ?? "").trim();
  const password = String(formData.get("password") ?? "").trim();

  if (username !== SA_USERNAME || password !== SA_PASSWORD) {
    // Log failed attempt
    await logAudit("superadmin_login_failed", username);
    return { ok: false, error: "Username atau password salah" };
  }

  // Log successful login
  await logAudit("superadmin_login_success", username);

  // Set session cookie with a simple token
  const cookieStore = await cookies();
  cookieStore.set("sa_session", "authenticated", {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    maxAge: 60 * 60 * 24 * 7, // 7 days
    path: "/",
  });

  redirect("/");
}

async function logAudit(action: string, actor: string): Promise<void> {
  try {
    await fetch(`${POSTGREST_URL}/audit_log`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        actor_kind: "superadmin",
        action,
        resource_type: "session",
        resource_id: actor,
        after: { timestamp: new Date().toISOString() },
      }),
    });
  } catch {
    // best-effort logging
  }
}
