import { getCurrentTenantContext } from "@/lib/rbac";
import { ChatClient } from "./chat-client";

export default async function ChatPage() {
  const context = await getCurrentTenantContext();
  if (!context.tenant) return <p className="text-on-surface-variant">Tenant belum tersedia.</p>;
  return <ChatClient tenantId={context.tenant.id} tenantName={context.tenant.name} />;
}
