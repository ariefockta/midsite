"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { getCurrentTenantContext, hasMinRole } from "@/lib/rbac";
import { serviceHeaders } from "@/lib/postgrest-service";

const POSTGREST_URL = process.env.POSTGREST_URL ?? "http://localhost:5430";

export async function updateWhatsappNumberAction(formData: FormData): Promise<void> {
  const context = await getCurrentTenantContext();
  if (!context.tenant || !hasMinRole(context.role, "admin")) return;

  // Normalize: strip non-digits except leading +
  const raw = String(formData.get("whatsapp_number") ?? "").trim();
  const whatsappNumber = raw.replace(/[^\d+]/g, "").slice(0, 20);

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
          whatsappNumber,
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
        content_json: { whatsappNumber },
      }),
    });
  }

  revalidatePath("/settings");
  redirect("/settings?saved=1");
}
