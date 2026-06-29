import { getCurrentTenantContext } from "@/lib/rbac";
import { SupportClient } from "./support-client";

export default async function SupportPage() {
  const context = await getCurrentTenantContext();
  if (!context.tenant) {
    return <p className="text-on-surface-variant">Tenant belum tersedia.</p>;
  }

  return (
    <SupportClient
      tenantName={context.tenant.name}
      canUseChat
    />
  );
}
