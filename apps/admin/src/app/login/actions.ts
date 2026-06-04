"use server";

import { redirect } from "next/navigation";
import { signIn, signUp } from "@/lib/insforge-auth";
import { setSession } from "@/lib/session";

export interface LoginResult {
  ok: boolean;
  error?: string;
}

export async function loginAction(formData: FormData): Promise<LoginResult> {
  const email = String(formData.get("email") ?? "").trim();
  const password = String(formData.get("password") ?? "");
  const mode = String(formData.get("mode") ?? "login");

  if (!email || !password) {
    return { ok: false, error: "Email dan password wajib diisi." };
  }

  try {
    const session = mode === "signup" ? await signUp(email, password) : await signIn(email, password);
    await setSession({
      accessToken: session.accessToken,
      refreshToken: session.refreshToken,
      user: session.user,
    });
  } catch (e) {
    return {
      ok: false,
      error:
        e instanceof Error
          ? e.message
          : "Gagal terhubung ke Insforge. Pastikan backend aktif (npm run dev:up).",
    };
  }

  // Signup → redirect to onboarding, Login → redirect to dashboard
  if (mode === "signup") {
    redirect("/onboarding");
  }
  redirect("/");
}
