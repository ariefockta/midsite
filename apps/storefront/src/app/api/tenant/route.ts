// Returns the current tenant_id from middleware headers.
// Used by client components (e.g. ChatWidget) that cannot directly access
// server headers.

import { NextRequest, NextResponse } from "next/server";
import { TENANT_HEADER } from "@/lib/tenant";

export async function GET(req: NextRequest) {
  const tenantId = req.headers.get(TENANT_HEADER) || "";
  return NextResponse.json({ tenant_id: tenantId });
}
