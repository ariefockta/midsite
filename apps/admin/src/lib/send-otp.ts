"use server";

const BASE_URL = process.env.NEXT_PUBLIC_BETTER_AUTH_URL ?? "http://localhost:4801";

/**
 * Send verification email via Better Auth.
 * Better Auth handles email verification natively through its emailAndPassword provider.
 */
export async function sendOtp(email: string): Promise<string> {
  try {
    const res = await fetch(`${BASE_URL}/api/auth/send-verification-email`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ email }),
    });
    if (!res.ok) {
      const err = await res.json();
      throw new Error(err.message || "Gagal mengirim kode verifikasi");
    }
    return email;
  } catch {
    throw new Error("Gagal mengirim kode verifikasi");
  }
}

/**
 * Verify OTP via Better Auth email verification.
 */
export async function verifyOtp(email: string, code: string): Promise<boolean> {
  try {
    const res = await fetch(`${BASE_URL}/api/auth/verify-email`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ email, code }),
    });
    return true;
  } catch {
    return false;
  }
}
