"use server";

import { revalidatePath } from "next/cache";

const POSTGREST_URL = process.env.POSTGREST_URL ?? "http://localhost:5430";
const INSFORGE_SERVICE_KEY = process.env.INSFORGE_SERVICE_KEY ?? "";

function svcHeaders(): HeadersInit {
  return {
    "Content-Type": "application/json",
    ...(INSFORGE_SERVICE_KEY ? { Authorization: `Bearer ${INSFORGE_SERVICE_KEY}` } : {}),
  };
}

export async function saveThemeAction(formData: FormData): Promise<{ ok: boolean; error?: string }> {
  const tenantId = String(formData.get("tenant_id") ?? "");
  const templateId = String(formData.get("template") ?? "lentera");
  const primaryColor = String(formData.get("primary_color") ?? "#00535b");
  const secondaryColor = String(formData.get("secondary_color") ?? "#8e4e14");

  if (!tenantId) return { ok: false, error: "Tenant ID required" };

  // Upsert theme_settings
  const existing = await fetch(
    `${POSTGREST_URL}/theme_settings?tenant_id=eq.${tenantId}&select=id&limit=1`,
    { headers: svcHeaders(), cache: "no-store" },
  );
  const rows = existing.ok ? await existing.json() : [];

  if (rows.length > 0) {
    // Update
    await fetch(`${POSTGREST_URL}/theme_settings?tenant_id=eq.${tenantId}`, {
      method: "PATCH",
      headers: svcHeaders(),
      body: JSON.stringify({
        template_id: templateId,
        primary_color: primaryColor,
        secondary_color: secondaryColor,
        published_at: new Date().toISOString(),
        updated_at: new Date().toISOString(),
      }),
    });
  } else {
    // Insert
    await fetch(`${POSTGREST_URL}/theme_settings`, {
      method: "POST",
      headers: { ...svcHeaders(), Prefer: "return=minimal" },
      body: JSON.stringify({
        tenant_id: tenantId,
        template_id: templateId,
        primary_color: primaryColor,
        secondary_color: secondaryColor,
        published_at: new Date().toISOString(),
      }),
    });
  }

  revalidatePath("/editor");
  return { ok: true };
}
