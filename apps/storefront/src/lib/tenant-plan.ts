// Fetch tenant subscription plan for storefront feature gating
import "server-only";
import { query } from "@/lib/db";

/**
 * Get the plan ID for a tenant. Returns "starter" if no subscription found.
 * Lightweight — only fetches the plan_code, not full quota.
 */
export async function getTenantPlanId(tenantId: string): Promise<string> {
  try {
    const result = await query<{ plan_code: string | null }>(
      "SELECT plan_code FROM subscription WHERE tenant_id = $1 ORDER BY created_at DESC LIMIT 1",
      [tenantId],
    );
    const code = result.rows[0]?.plan_code;
    if (!code || code === "free" || code === "starter") return "starter";
    if (code === "basic" || code === "pro") return "pro";
    if (code === "business") return "business";
    return "starter";
  } catch {
    return "starter";
  }
}
