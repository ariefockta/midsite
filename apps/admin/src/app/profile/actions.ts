"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { getSessionUser } from "@/lib/session";
import { getCurrentTenantContext } from "@/lib/rbac";
import { serviceHeaders } from "@/lib/postgrest-service";
import { createHash } from "crypto";

const POSTGREST_URL = process.env.POSTGREST_URL ?? "http://localhost:5430";

function hashPassword(password: string): string {
  return createHash("sha256").update(password).digest("hex");
}

export async function updateProfileAction(formData: FormData): Promise<void> {
  const user = await getSessionUser();
  if (!user) return;
  const ctx = await getCurrentTenantContext();
  if (!ctx.tenant) return;

  const displayName = String(formData.get("display_name") ?? "").trim().slice(0, 120);
  const phone = String(formData.get("phone") ?? "").trim().replace(/[^\d+]/g, "").slice(0, 20);
  const email = String(formData.get("email") ?? "").trim().toLowerCase();

  if (!displayName || !email) return;

  // Update platform_user email
  await fetch(`${POSTGREST_URL}/platform_user?id=eq.${encodeURIComponent(user.id)}`, {
    method: "PATCH",
    headers: serviceHeaders({ "Content-Type": "application/json" }),
    body: JSON.stringify({ email }),
  });

  // Update membership display_name + phone
  await fetch(
    `${POSTGREST_URL}/user_membership?user_id=eq.${encodeURIComponent(user.id)}&tenant_id=eq.${encodeURIComponent(ctx.tenant.id)}`,
    {
      method: "PATCH",
      headers: serviceHeaders({ "Content-Type": "application/json" }),
      body: JSON.stringify({ display_name: displayName, phone }),
    },
  );

  revalidatePath("/profile");
  revalidatePath("/");
  redirect("/profile?saved=1");
}

export async function changePasswordAction(formData: FormData): Promise<void> {
  const user = await getSessionUser();
  if (!user) return;

  const currentPassword = String(formData.get("current_password") ?? "");
  const newPassword = String(formData.get("new_password") ?? "");
  const confirmPassword = String(formData.get("confirm_password") ?? "");

  if (!currentPassword || !newPassword || newPassword.length < 6) return;
  if (newPassword !== confirmPassword) return;

  // Verify current password
  const res = await fetch(
    `${POSTGREST_URL}/platform_user?id=eq.${encodeURIComponent(user.id)}&select=password_hash&limit=1`,
    { headers: serviceHeaders(), cache: "no-store" },
  );
  if (!res.ok) return;
  const rows = await res.json();
  if (!rows[0]) return;

  const currentHash = hashPassword(currentPassword);
  if (currentHash !== rows[0].password_hash) return;

  // Update password
  const newHash = hashPassword(newPassword);
  await fetch(`${POSTGREST_URL}/platform_user?id=eq.${encodeURIComponent(user.id)}`, {
    method: "PATCH",
    headers: serviceHeaders({ "Content-Type": "application/json" }),
    body: JSON.stringify({ password_hash: newHash }),
  });

  revalidatePath("/profile");
  redirect("/profile?saved=1");
}
