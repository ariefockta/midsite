"use server";

import { revalidatePath } from "next/cache";

const POSTGREST_URL = process.env.POSTGREST_URL ?? "http://localhost:5430";

export async function processWithdrawalAction(formData: FormData) {
  const id = String(formData.get("id") ?? "");
  const action = String(formData.get("action") ?? "");
  if (!id || !["completed", "rejected"].includes(action)) return;

  await fetch(`${POSTGREST_URL}/withdrawal?id=eq.${encodeURIComponent(id)}`, {
    method: "PATCH",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      status: action,
      processed_at: new Date().toISOString(),
    }),
  });

  revalidatePath("/disbursements");
}
