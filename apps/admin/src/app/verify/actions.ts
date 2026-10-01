"use server";

import { redirect } from "next/navigation";
import { cookies } from "next/headers";
import { getSessionUser } from "@/lib/session";
import { sendOtp, verifyOtp } from "@/lib/send-otp";

export interface VerifyResult {
  ok: boolean;
  error?: string;
}

export async function verifyOtpAction(formData: FormData): Promise<VerifyResult> {
  const code = String(formData.get("code") ?? "").trim();

  if (!code || code.length !== 6) {
    return { ok: false, error: "Masukkan 6 digit kode verifikasi" };
  }

  const user = await getSessionUser();
  if (!user) {
    return { ok: false, error: "Sesi tidak ditemukan. Silakan login ulang." };
  }

  const valid = await verifyOtp(user.email, code);
  if (!valid) {
    return { ok: false, error: "Kode tidak valid atau sudah kedaluwarsa" };
  }

  const store = await cookies();
  const plan = store.get("midsite_onboarding_plan")?.value ?? "starter";
  const template = store.get("midsite_onboarding_template")?.value ?? "lentera";
  redirect(`/onboarding?plan=${encodeURIComponent(plan)}&template=${encodeURIComponent(template)}`);
}

export async function resendOtpAction(): Promise<VerifyResult> {
  const user = await getSessionUser();
  if (!user) {
    return { ok: false, error: "Sesi tidak ditemukan. Silakan login ulang." };
  }

  try {
    await sendOtp(user.email);
    return { ok: true };
  } catch {
    return { ok: false, error: "Gagal mengirim ulang kode" };
  }
}
