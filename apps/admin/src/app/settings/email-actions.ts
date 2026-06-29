"use server";

import { revalidatePath } from "next/cache";
import { getCurrentTenantContext, hasMinRole } from "@/lib/rbac";

const POSTGREST_URL = process.env.POSTGREST_URL ?? "http://localhost:5430";
const INSFORGE_SERVICE_KEY = process.env.INSFORGE_SERVICE_KEY ?? "";

function svcHeaders(): HeadersInit {
  return {
    "Content-Type": "application/json",
    ...(INSFORGE_SERVICE_KEY ? { Authorization: `Bearer ${INSFORGE_SERVICE_KEY}` } : {}),
  };
}

export async function updateEmailPrefsAction(formData: FormData): Promise<void> {
  const ctx = await getCurrentTenantContext();
  if (!ctx.tenant || !hasMinRole(ctx.role, "admin")) return;

  const tenantId = String(formData.get("tenant_id") ?? "");
  if (tenantId !== ctx.tenant.id) return;
  if (!tenantId) return;

  const emailOrderPaid = formData.get("email_order_paid") === "on";
  const emailShipped = formData.get("email_shipped") === "on";
  const emailCancelled = formData.get("email_cancelled") === "on";

  // Get current theme_settings
  const res = await fetch(
    `${POSTGREST_URL}/theme_settings?tenant_id=eq.${encodeURIComponent(tenantId)}&select=id,content_json&limit=1`,
    { headers: svcHeaders(), cache: "no-store" },
  );

  if (!res.ok) return;
  const rows = await res.json();

  const emailPrefs = {
    emailOrderPaid,
    emailShipped,
    emailCancelled,
  };

  if (rows.length > 0) {
    const existing = rows[0];
    const contentJson = existing.content_json ?? {};
    contentJson.emailPrefs = emailPrefs;

    await fetch(`${POSTGREST_URL}/theme_settings?id=eq.${existing.id}`, {
      method: "PATCH",
      headers: svcHeaders(),
      body: JSON.stringify({ content_json: contentJson }),
    });
  } else {
    await fetch(`${POSTGREST_URL}/theme_settings`, {
      method: "POST",
      headers: svcHeaders(),
      body: JSON.stringify({
        tenant_id: tenantId,
        template_id: "lentera",
        primary_color: "#00535b",
        content_json: { emailPrefs },
      }),
    });
  }

  revalidatePath("/settings");
}
