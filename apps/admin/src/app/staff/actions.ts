"use server";

import { revalidatePath } from "next/cache";

const POSTGREST_URL = process.env.POSTGREST_URL ?? "http://localhost:5430";
const INSFORGE_SERVICE_KEY = process.env.INSFORGE_SERVICE_KEY ?? "";

function authHeaders(): HeadersInit {
  const h: Record<string, string> = { "Content-Type": "application/json" };
  if (INSFORGE_SERVICE_KEY) h.Authorization = `Bearer ${INSFORGE_SERVICE_KEY}`;
  return h;
}

export async function inviteStaffAction(formData: FormData): Promise<void> {
  const tenantId = String(formData.get("tenant_id") ?? "");
  const email = String(formData.get("email") ?? "");
  const role = String(formData.get("role") ?? "staff");

  if (!tenantId || !email) return;

  const res = await fetch(`${POSTGREST_URL}/user_membership`, {
    method: "POST",
    headers: { ...authHeaders(), Prefer: "return=minimal" },
    body: JSON.stringify({
      tenant_id: tenantId,
      email,
      role,
    }),
  });

  if (!res.ok) {
    console.error("Failed to invite staff:", res.status, await res.text());
    return;
  }

  revalidatePath("/staff");
}

export async function removeStaffAction(formData: FormData): Promise<void> {
  const id = String(formData.get("id") ?? "");

  if (!id) return;

  const res = await fetch(`${POSTGREST_URL}/user_membership?id=eq.${id}`, {
    method: "DELETE",
    headers: authHeaders(),
  });

  if (!res.ok) {
    console.error("Failed to remove staff:", res.status, await res.text());
    return;
  }

  revalidatePath("/staff");
}
