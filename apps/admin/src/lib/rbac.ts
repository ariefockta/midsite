import "server-only";

import { adminListTenants } from "@/lib/db";
import { getSessionUser } from "@/lib/session";
import { getUserTenantMembership } from "@/lib/tenant-access";

export type TenantRole = "owner" | "admin" | "staff";

const ROLE_ORDER: Record<TenantRole, number> = {
  owner: 3,
  admin: 2,
  staff: 1,
};

export function hasMinRole(current: TenantRole | null, minRole: TenantRole): boolean {
  if (!current) return false;
  return ROLE_ORDER[current] >= ROLE_ORDER[minRole];
}

export async function getCurrentTenantContext(): Promise<{
  userId: string | null;
  tenant: { id: string; subdomain: string; name: string } | null;
  role: TenantRole | null;
  displayName: string | null;
  email: string | null;
}> {
  const user = await getSessionUser();
  if (!user) return { userId: null, tenant: null, role: null, displayName: null, email: null };

  const tenants = await adminListTenants();
  const tenant = tenants[0] ?? null;
  if (!tenant) return { userId: user.id, tenant: null, role: null, displayName: null, email: user.email };

  const membership = await getUserTenantMembership(user.id, tenant.id);
  const role: TenantRole | null = membership?.role ?? null;
  const displayName = membership?.display_name ?? null;

  return { userId: user.id, tenant, role, displayName, email: user.email };
}
