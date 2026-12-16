import "server-only";
import { createClient } from "@supabase/supabase-js";

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
const supabaseServiceKey = process.env.SUPABASE_SERVICE_ROLE_KEY;

if (!supabaseUrl || !supabaseServiceKey) {
  throw new Error(
    "NEXT_PUBLIC_SUPABASE_URL dan SUPABASE_SERVICE_ROLE_KEY wajib diatur",
  );
}

const supabase = createClient(supabaseUrl, supabaseServiceKey, {
  auth: { persistSession: false, autoRefreshToken: false },
});

export interface TenantAccessRow {
  id: string;
  subdomain: string;
  name: string;
  created_at: string;
}

export interface TenantMembershipRow {
  role: "owner" | "admin" | "staff";
  display_name: string | null;
  email: string | null;
}

export async function listUserTenants(userId: string, activeTenantId: string | null = null) {
  const { data, error } = await supabase
    .from("user_membership")
    .select("tenant(id, subdomain, name, created_at)")
    .eq("user_id", userId)
    .eq("status", "active");

  if (error) return [];
  const tenants = (data ?? []).map((row: any) => ({
    id: row.tenant.id,
    subdomain: row.tenant.subdomain,
    name: row.tenant.name,
    created_at: row.tenant.created_at,
  }));
  if (!activeTenantId) return tenants;
  return tenants.sort((a, b) => Number(b.id === activeTenantId) - Number(a.id === activeTenantId));
}

export async function getUserTenantMembership(
  userId: string,
  tenantId: string,
): Promise<TenantMembershipRow | null> {
  const { data, error } = await supabase
    .from("user_membership")
    .select("role,display_name,email")
    .eq("user_id", userId)
    .eq("tenant_id", tenantId)
    .eq("status", "active")
    .limit(1)
    .maybeSingle();

  if (error || !data) return null;
  return data as TenantMembershipRow;
}
