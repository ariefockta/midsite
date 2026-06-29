"use server";

import { revalidatePath } from "next/cache";
import { getCurrentTenantContext, hasMinRole } from "@/lib/rbac";
import { getTenantQuota } from "@/lib/quota";

const POSTGREST_URL = process.env.POSTGREST_URL ?? "http://localhost:5430";
const INSFORGE_SERVICE_KEY = process.env.INSFORGE_SERVICE_KEY ?? "";

function headers(): HeadersInit {
  return {
    "Content-Type": "application/json",
    ...(INSFORGE_SERVICE_KEY ? { Authorization: `Bearer ${INSFORGE_SERVICE_KEY}` } : {}),
  };
}

function normalizeHost(value: string): string {
  return value
    .trim()
    .toLowerCase()
    .replace(/^https?:\/\//, "")
    .replace(/\/.*$/, "")
    .replace(/\.$/, "");
}

export async function addCustomDomainAction(formData: FormData): Promise<void> {
  const ctx = await getCurrentTenantContext();
  if (!ctx.tenant || !hasMinRole(ctx.role, "admin")) return;

  const host = normalizeHost(String(formData.get("host") ?? ""));
  if (!host || host === "localhost" || !/^(?:[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?\.)+[a-z]{2,63}$/.test(host)) {
    return;
  }

  const quota = await getTenantQuota(ctx.tenant.id);
  if (!quota.plan.features.customDomain || quota.plan.maxDomains < 1) return;

  const existingRes = await fetch(
    `${POSTGREST_URL}/custom_domain?tenant_id=eq.${ctx.tenant.id}&select=id`,
    { headers: headers(), cache: "no-store" },
  );
  const existing = existingRes.ok ? await existingRes.json() : [];
  if (existing.length >= quota.plan.maxDomains) return;

  await fetch(`${POSTGREST_URL}/custom_domain`, {
    method: "POST",
    headers: { ...headers(), Prefer: "resolution=ignore-duplicates" },
    body: JSON.stringify({ tenant_id: ctx.tenant.id, host, status: "pending_dns" }),
  });
  revalidatePath("/settings");
}

export async function removeCustomDomainAction(formData: FormData): Promise<void> {
  const ctx = await getCurrentTenantContext();
  if (!ctx.tenant || !hasMinRole(ctx.role, "admin")) return;
  const domainId = String(formData.get("domain_id") ?? "");
  if (!domainId) return;

  await fetch(
    `${POSTGREST_URL}/custom_domain?id=eq.${encodeURIComponent(domainId)}&tenant_id=eq.${ctx.tenant.id}`,
    { method: "DELETE", headers: headers() },
  );
  revalidatePath("/settings");
}
