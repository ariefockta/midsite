"use server";

import { redirect } from "next/navigation";
import { signIn, signUp } from "@/lib/insforge-auth";
import { setSession } from "@/lib/session";
import { sendOtp } from "@/lib/send-otp";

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

  // Signup → send OTP email → redirect to verify page
  if (mode === "signup") {
    try {
      await sendOtp(email);
    } catch (e) {
      console.error("[login] Failed to send OTP:", e);
      // Still redirect to verify — user can resend
    }
    redirect("/verify");
  }

  // Login → redirect to dashboard
  redirect("/");
}
