// Quota & feature gating for merchant admin
// Checks plan limits before allowing actions

import { getPlanById, normalizePlanId, canAddProduct, canAddStaff, hasFeature, type PlanConfig } from "@midsite/shared/plans";
import { serviceHeaders } from "@/lib/postgrest-service";

const POSTGREST_URL = process.env.POSTGREST_URL ?? "http://localhost:5430";

export interface TenantQuota {
  planId: string;
  plan: PlanConfig;
  subscriptionStatus: string | null;
  productCount: number;
  staffCount: number;
  canAddProduct: boolean;
  canAddStaff: boolean;
}

/**
 * Get the current plan and usage for a tenant.
 * Returns plan config + current counts + whether actions are allowed.
 */
export async function getTenantQuota(tenantId: string): Promise<TenantQuota> {
  // Fetch subscription to get plan_code. Do not filter only active here:
  // onboarding paid plans start as pending_payment, but the admin should still
  // display the selected package instead of falling back to Starter.
  const subRes = await fetch(
    `${POSTGREST_URL}/subscription?tenant_id=eq.${encodeURIComponent(tenantId)}&select=plan_code,status&order=created_at.desc&limit=1`,
    { headers: serviceHeaders(), cache: "no-store" },
  );
  let planId = "starter";
  let subscriptionStatus: string | null = null;
  if (subRes.ok) {
    const subs = await subRes.json();
    if (subs.length > 0 && subs[0].plan_code) {
      // Map DB code to our plan ID (DB uses "free", we use "starter")
      planId = normalizePlanId(subs[0].plan_code);
      subscriptionStatus = subs[0].status ?? null;
    }
  }

  // Count products
  const productRes = await fetch(
    `${POSTGREST_URL}/product?tenant_id=eq.${encodeURIComponent(tenantId)}&select=id`,
    { headers: serviceHeaders(), cache: "no-store" },
  );
  const productCount = productRes.ok ? (await productRes.json()).length : 0;

  // Count staff (user_membership)
  const staffRes = await fetch(
    `${POSTGREST_URL}/user_membership?tenant_id=eq.${encodeURIComponent(tenantId)}&select=id`,
    { headers: serviceHeaders(), cache: "no-store" },
  );
  const staffCount = staffRes.ok ? (await staffRes.json()).length : 1;

  const plan = getPlanById(planId);

  return {
    planId,
    plan,
    subscriptionStatus,
    productCount,
    staffCount,
    canAddProduct: canAddProduct(planId, productCount),
    canAddStaff: canAddStaff(planId, staffCount),
  };
}

export { hasFeature, getPlanById };
