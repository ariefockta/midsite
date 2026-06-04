// Helper resolve tenant dari header (di-set oleh middleware) untuk Server
// Components.

import { headers } from "next/headers";

export const TENANT_HEADER = "x-midsite-tenant-id";
export const SUBDOMAIN_HEADER = "x-midsite-subdomain";

export interface ResolvedTenant {
  tenantId: string | null;
  subdomain: string | null;
}

export async function getTenantFromHeaders(): Promise<ResolvedTenant> {
  const h = await headers();
  return {
    tenantId: h.get(TENANT_HEADER),
    subdomain: h.get(SUBDOMAIN_HEADER),
  };
}
