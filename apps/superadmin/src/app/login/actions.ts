"use server";

import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { createSuperadminSession, SUPERADMIN_COOKIE, superadminCookieMaxAge } from "@/lib/session";
import { serviceHeaders } from "@/lib/postgrest";
import { timingSafeEqual } from "node:crypto";

const SA_USERNAME = process.env.SA_USERNAME ?? "admin";
const SA_PASSWORD = process.env.SA_PASSWORD ?? (process.env.NODE_ENV === "production" ? "" : "midsite2024!");
const POSTGREST_URL = process.env.POSTGREST_URL ?? "http://localhost:5430";

export async function loginAction(formData: FormData): Promise<{ ok: boolean; error?: string }> {
  const username = String(formData.get("username") ?? "").trim();
  const password = String(formData.get("password") ?? "").trim();

  const usernameValid = safeEqual(username, SA_USERNAME);
  const passwordValid = Boolean(SA_PASSWORD) && safeEqual(password, SA_PASSWORD);
  if (!usernameValid || !passwordValid) {
    await new Promise((resolve) => setTimeout(resolve, 400));
    // Log failed attempt
    await logAudit("superadmin_login_failed", username);
    return { ok: false, error: "Username atau password salah" };
  }

  // Log successful login
  await logAudit("superadmin_login_success", username);

  // Set session cookie with a simple token
  const cookieStore = await cookies();
  cookieStore.set(SUPERADMIN_COOKIE, createSuperadminSession(username), {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "strict",
    maxAge: superadminCookieMaxAge,
    path: "/",
  });

  redirect("/");
}

function safeEqual(actual: string, expected: string): boolean {
  const actualBuffer = Buffer.from(actual);
  const expectedBuffer = Buffer.from(expected);
  return actualBuffer.length === expectedBuffer.length
    && timingSafeEqual(actualBuffer, expectedBuffer);
}

async function logAudit(action: string, actor: string): Promise<void> {
  try {
    await fetch(`${POSTGREST_URL}/audit_log`, {
      method: "POST",
      headers: serviceHeaders(),
      body: JSON.stringify({
        actor_kind: "system",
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
