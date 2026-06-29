import "server-only";

import { adminListTenants } from "@/lib/insforge";
import { getSessionUser } from "@/lib/session";

const POSTGREST_URL = process.env.POSTGREST_URL ?? "http://localhost:5430";
const INSFORGE_SERVICE_KEY = process.env.INSFORGE_SERVICE_KEY ?? "";

export type TenantRole = "owner" | "admin" | "staff";

const ROLE_ORDER: Record<TenantRole, number> = {
  owner: 3,
  admin: 2,
  staff: 1,
};

function authHeaders(): HeadersInit {
  const h: Record<string, string> = { "Content-Type": "application/json" };
  if (INSFORGE_SERVICE_KEY) h.Authorization = `Bearer ${INSFORGE_SERVICE_KEY}`;
  return h;
}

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

  const res = await fetch(
    `${POSTGREST_URL}/user_membership?tenant_id=eq.${encodeURIComponent(tenant.id)}&user_id=eq.${encodeURIComponent(user.id)}&status=eq.active&select=role,display_name&limit=1`,
    { headers: authHeaders(), cache: "no-store" },
  );
  if (!res.ok) return { userId: user.id, tenant, role: null, displayName: null, email: user.email };

  const rows = (await res.json()) as Array<{ role?: string; display_name?: string | null }>;
  const roleRaw = rows[0]?.role;
  const role: TenantRole | null =
    roleRaw === "owner" || roleRaw === "admin" || roleRaw === "staff"
      ? roleRaw
      : null;
  const displayName = rows[0]?.display_name ?? null;

  return { userId: user.id, tenant, role, displayName, email: user.email };
}
