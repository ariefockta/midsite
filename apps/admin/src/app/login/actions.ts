"use server";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";

export interface LoginResult {
  ok: boolean;
  error?: string;
}

const BASE_URL = process.env.NEXT_PUBLIC_BETTER_AUTH_URL ?? "http://localhost:4801";

export async function loginAction(formData: FormData): Promise<LoginResult> {
  const email = String(formData.get("email") ?? "").trim();
  const password = String(formData.get("password") ?? "");
  const mode = String(formData.get("mode") ?? "login");

  if (!email || !password) {
    return { ok: false, error: "Email dan password wajib diisi." };
  }

  try {
    const endpoint = mode === "signup" ? "sign-up/email" : "sign-in/email";
    const body: Record<string, string | undefined> = { email, password };
    if (mode === "signup") {
      body.name = email.split("@")[0];
    }

    const res = await fetch(`${BASE_URL}/api/auth/${endpoint}`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(body),
    });

    if (!res.ok) {
      const err = await res.json();
      return { ok: false, error: err.message || "Autentikasi gagal" };
    }

    const data = await res.json();
    const token = data.token as string;

    const cookieStore = await cookies();
    cookieStore.set("better-auth.session_token", token, {
      httpOnly: true,
      secure: process.env.NODE_ENV === "production",
      sameSite: "lax",
      path: "/",
      maxAge: 60 * 60 * 24 * 7, // 7 days
    });

    return { ok: true };
  } catch (e) {
    return {
      ok: false,
      error:
        e instanceof Error
          ? e.message
          : "Gagal terhubung ke database. Pastikan backend aktif (npm run dev:up).",
    };
  }
}

export async function logoutAction(): Promise<void> {
  const cookieStore = await cookies();
  cookieStore.delete("better-auth.session_token");
  redirect("/login");
}
