"use server";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { cookies } from "next/headers";

const BASE_URL = process.env.NEXT_PUBLIC_BETTER_AUTH_URL ?? "http://localhost:4801";

export async function updateProfileAction(formData: FormData): Promise<void> {
  const displayName = String(formData.get("display_name") ?? "").trim().slice(0, 120);
  const email = String(formData.get("email") ?? "").trim().toLowerCase();
  if (!displayName || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) return;

  try {
    const cookieStore = await cookies();
    const token = cookieStore.get("better-auth.session_token")?.value;

    const res = await fetch(`${BASE_URL}/api/auth/update-user`, {
      method: "PATCH",
      headers: {
        "Content-Type": "application/json",
        ...(token ? { Authorization: `Bearer ${token}` } : {}),
      },
      body: JSON.stringify({
        userId: "current",
        data: { email, name: displayName },
      }),
    });

    if (!res.ok) return;
  } catch {
    return;
  }

  revalidatePath("/profile");
  revalidatePath("/");
  redirect("/profile?saved=1");
}

export async function changePasswordAction(formData: FormData): Promise<void> {
  const newPassword = String(formData.get("new_password") ?? "");
  const confirmPassword = String(formData.get("confirm_password") ?? "");
  if (newPassword.length < 8 || newPassword.length > 256 || newPassword !== confirmPassword) return;

  try {
    const cookieStore = await cookies();
    const token = cookieStore.get("better-auth.session_token")?.value;

    const res = await fetch(`${BASE_URL}/api/auth/set-password`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        ...(token ? { Authorization: `Bearer ${token}` } : {}),
      },
      body: JSON.stringify({ newPassword }),
    });

    if (!res.ok) return;
  } catch {
    return;
  }

  revalidatePath("/profile");
  redirect("/profile?saved=1");
}
