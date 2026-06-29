"use server";

import { revalidatePath } from "next/cache";
import { getCurrentTenantContext, hasMinRole } from "@/lib/rbac";
import { serviceHeaders } from "@/lib/postgrest-service";

const POSTGREST_URL = process.env.POSTGREST_URL ?? "http://localhost:5430";

export async function updateManualPaymentAction(formData: FormData): Promise<void> {
  const context = await getCurrentTenantContext();
  if (!context.tenant || !hasMinRole(context.role, "admin")) return;

  const manualPayment = {
    enabled: true,
    bankName: String(formData.get("bank_name") ?? "").trim().slice(0, 80),
    accountNumber: String(formData.get("account_number") ?? "").trim().replace(/[^\d -]/g, "").slice(0, 40),
    accountHolder: String(formData.get("account_holder") ?? "").trim().slice(0, 120),
    qrisLabel: String(formData.get("qris_label") ?? "").trim().slice(0, 160),
    instructions: String(formData.get("instructions") ?? "").trim().slice(0, 800),
    codEnabled: formData.get("cod_enabled") === "on",
  };

  if (!manualPayment.instructions) {
    manualPayment.instructions = "Silakan transfer sesuai nominal order. Pesanan diproses setelah admin toko memverifikasi pembayaran.";
  }

  const response = await fetch(
    `${POSTGREST_URL}/theme_settings?tenant_id=eq.${encodeURIComponent(context.tenant.id)}&select=id,content_json&limit=1`,
    { headers: serviceHeaders(), cache: "no-store" },
  );
  if (!response.ok) return;
  const existing = (await response.json())[0];

  if (existing) {
    await fetch(`${POSTGREST_URL}/theme_settings?id=eq.${encodeURIComponent(existing.id)}`, {
      method: "PATCH",
      headers: serviceHeaders({ "Content-Type": "application/json" }),
      body: JSON.stringify({
        content_json: {
          ...(existing.content_json ?? {}),
          manualPayment,
        },
      }),
    });
  } else {
    await fetch(`${POSTGREST_URL}/theme_settings`, {
      method: "POST",
      headers: serviceHeaders({ "Content-Type": "application/json" }),
      body: JSON.stringify({
        tenant_id: context.tenant.id,
        template_id: "lentera",
        primary_color: "#00535b",
        content_json: { manualPayment },
      }),
    });
  }

  revalidatePath("/settings");
}
