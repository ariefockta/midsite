import { NextRequest, NextResponse } from "next/server";
import { getCurrentTenantContext } from "@/lib/rbac";
import { serviceHeaders } from "@/lib/postgrest-service";

const POSTGREST_URL = process.env.POSTGREST_URL ?? "http://localhost:5430";

export async function GET(req: NextRequest) {
  const context = await getCurrentTenantContext();
  const tenantId = req.nextUrl.searchParams.get("tenant_id");
  if (!context.tenant || tenantId !== context.tenant.id) return NextResponse.json({ error: "Unauthorized" }, { status: 403 });
  const response = await fetch(`${POSTGREST_URL}/chat_conversation?tenant_id=eq.${tenantId}&select=*&order=updated_at.desc,created_at.desc`, { headers: serviceHeaders(), cache: "no-store" });
  return NextResponse.json({ conversations: response.ok ? await response.json() : [] });
}
