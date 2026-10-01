// Fetch tenant subscription plan for storefront feature gating
import "server-only";

const POSTGREST_URL = process.env.POSTGREST_URL ?? "http://localhost:5430";

/**
 * Get the plan ID for a tenant. Returns "starter" if no subscription found.
 * Lightweight — only fetches the plan_code, not full quota.
 */
export async function getTenantPlanId(tenantId: string): Promise<string> {
  try {
    const res = await fetch(
      `${POSTGREST_URL}/subscription?tenant_id=eq.${encodeURIComponent(tenantId)}&select=plan_code&order=created_at.desc&limit=1`,
      { cache: "no-store" },
    );
    if (!res.ok) return "starter";
    const rows = await res.json();
    const code = rows[0]?.plan_code;
    if (!code || code === "free" || code === "starter") return "starter";
    if (code === "basic" || code === "pro") return "pro";
    if (code === "business") return "business";
    return "starter";
  } catch {
    return "starter";
  }
}
