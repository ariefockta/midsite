"use server";

import { revalidatePath } from "next/cache";

const POSTGREST_URL = process.env.POSTGREST_URL ?? "http://localhost:5430";
const INSFORGE_SERVICE_KEY = process.env.INSFORGE_SERVICE_KEY ?? "";

function svcHeaders(): HeadersInit {
  return { "Content-Type": "application/json", ...(INSFORGE_SERVICE_KEY ? { Authorization: `Bearer ${INSFORGE_SERVICE_KEY}` } : {}) };
}

export async function requestWithdrawalAction(formData: FormData) {
  const tenantId = String(formData.get("tenant_id") ?? "");
  const amount = Number(formData.get("amount") ?? 0);
  const bankName = String(formData.get("bank_name") ?? "").trim();
  const bankAccount = String(formData.get("bank_account") ?? "").trim();
  const bankHolder = String(formData.get("bank_holder") ?? "").trim();

  if (!tenantId || amount < 50000 || !bankName || !bankAccount || !bankHolder) return;

  // Create withdrawal request
  await fetch(`${POSTGREST_URL}/withdrawal`, {
    method: "POST",
    headers: svcHeaders(),
    body: JSON.stringify({
      tenant_id: tenantId,
      amount_idr: amount,
      bank_name: bankName,
      bank_account: bankAccount,
      bank_holder: bankHolder,
      status: "pending",
    }),
  });

  // Save bank info to tenant for next time
  await fetch(`${POSTGREST_URL}/tenant?id=eq.${encodeURIComponent(tenantId)}`, {
    method: "PATCH",
    headers: svcHeaders(),
    body: JSON.stringify({ bank_name: bankName, bank_account: bankAccount, bank_holder: bankHolder }),
  });

  revalidatePath("/balance");
}
