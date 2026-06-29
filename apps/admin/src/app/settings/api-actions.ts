"use server";

import { revalidatePath } from "next/cache";
import { randomBytes } from "node:crypto";
import { getCurrentTenantContext, hasMinRole } from "@/lib/rbac";

const POSTGREST_URL = process.env.POSTGREST_URL ?? "http://localhost:5430";
const INSFORGE_SERVICE_KEY = process.env.INSFORGE_SERVICE_KEY ?? "";

function svcHeaders(): HeadersInit {
  return {
    "Content-Type": "application/json",
    ...(INSFORGE_SERVICE_KEY ? { Authorization: `Bearer ${INSFORGE_SERVICE_KEY}` } : {}),
  };
}

/**
 * Generate a new API key for the tenant.
 * Stores it in theme_settings.content_json.apiKey
 */
export async function regenerateApiKeyAction(formData: FormData): Promise<void> {
  const ctx = await getCurrentTenantContext();
  if (!ctx.tenant || !hasMinRole(ctx.role, "admin")) return;

  const tenantId = String(formData.get("tenant_id") ?? "");
  if (tenantId !== ctx.tenant.id) return;
  if (!tenantId) return;

  const newKey = `msk_${randomBytes(24).toString("hex")}`;

  // Get current theme_settings
  const res = await fetch(
    `${POSTGREST_URL}/theme_settings?tenant_id=eq.${encodeURIComponent(tenantId)}&select=id,content_json&limit=1`,
    { headers: svcHeaders(), cache: "no-store" },
  );
  if (!res.ok) return;
  const rows = await res.json();

  if (rows.length > 0) {
    const existing = rows[0];
    const contentJson = existing.content_json ?? {};
    contentJson.apiKey = newKey;
    contentJson.apiKeyCreatedAt = new Date().toISOString();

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
        content_json: { apiKey: newKey, apiKeyCreatedAt: new Date().toISOString() },
      }),
    });
  }

  revalidatePath("/settings");
}

/**
 * Get the current API key for the tenant.
 */
export async function getApiKey(tenantId: string): Promise<{ key: string | null; createdAt: string | null }> {
  const ctx = await getCurrentTenantContext();
  if (!ctx.tenant || !hasMinRole(ctx.role, "admin")) {
    return { key: null, createdAt: null };
  }
  if (tenantId !== ctx.tenant.id) {
    return { key: null, createdAt: null };
  }

  const res = await fetch(
    `${POSTGREST_URL}/theme_settings?tenant_id=eq.${encodeURIComponent(tenantId)}&select=content_json&limit=1`,
    { headers: svcHeaders(), cache: "no-store" },
  );
  if (!res.ok) return { key: null, createdAt: null };
  const rows = await res.json();
  if (rows.length === 0) return { key: null, createdAt: null };
  const cj = rows[0].content_json ?? {};
  return { key: cj.apiKey ?? null, createdAt: cj.apiKeyCreatedAt ?? null };
}
