"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { getCurrentTenantContext, hasMinRole } from "@/lib/rbac";
import { serviceHeaders } from "@/lib/postgrest-service";

const POSTGREST_URL = process.env.POSTGREST_URL ?? "http://localhost:5430";

export async function updateShippingOriginAction(formData: FormData): Promise<void> {
  const context = await getCurrentTenantContext();
  if (!context.tenant || !hasMinRole(context.role, "admin")) return;

  const postalCode = String(formData.get("postal_code") ?? "").replace(/\D/g, "").slice(0, 5);
  if (!/^\d{5}$/.test(postalCode)) return;

  const shippingOrigin = {
    senderName: String(formData.get("sender_name") ?? "").trim().slice(0, 120),
    phone: String(formData.get("phone") ?? "").trim().replace(/[^\d+]/g, "").slice(0, 20),
    addressLine: String(formData.get("address_line") ?? "").trim().slice(0, 500),
    province: String(formData.get("province") ?? "").trim().slice(0, 120),
    city: String(formData.get("city") ?? "").trim().slice(0, 120),
    district: String(formData.get("district") ?? "").trim().slice(0, 120),
    village: String(formData.get("village") ?? "").trim().slice(0, 120),
    postalCode,
  };

  const response = await fetch(
    `${POSTGREST_URL}/theme_settings?tenant_id=eq.${context.tenant.id}&select=id,content_json&limit=1`,
    { headers: serviceHeaders(), cache: "no-store" },
  );
  if (!response.ok) return;
  const rows = await response.json();
  const existing = rows[0];

  if (existing) {
    await fetch(`${POSTGREST_URL}/theme_settings?id=eq.${existing.id}`, {
      method: "PATCH",
      headers: serviceHeaders({ "Content-Type": "application/json" }),
      body: JSON.stringify({
        content_json: {
          ...(existing.content_json ?? {}),
          shippingOrigin,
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
        content_json: { shippingOrigin },
      }),
    });
  }

  revalidatePath("/settings");
  redirect("/settings?saved=1");
}
