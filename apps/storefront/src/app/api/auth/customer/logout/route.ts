import { NextRequest, NextResponse } from "next/server";
import { cookies } from "next/headers";

export async function POST(req: NextRequest) {
  const body = await req.json().catch(() => ({}));
  const tenantId = body.tenant_id ?? "";
  if (tenantId) {
    const store = await cookies();
    store.delete(`midsite_customer_${tenantId.replace(/-/g, "")}`);
  }
  return NextResponse.json({ ok: true });
}
