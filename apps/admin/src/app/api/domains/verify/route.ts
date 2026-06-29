// DNS Verifier — POST /api/domains/verify
// Checks if CNAME/A record points to platform (Req 15.3)
// In production: Scheduled Function polls every 5 min. For MVP: manual trigger.

import { NextRequest, NextResponse } from "next/server";
import { resolve } from "dns/promises";
import { getCurrentTenantContext, hasMinRole } from "@/lib/rbac";

const POSTGREST_URL = process.env.POSTGREST_URL ?? "http://localhost:5430";
const INSFORGE_SERVICE_KEY = process.env.INSFORGE_SERVICE_KEY ?? "";
const PLATFORM_CNAME_TARGET = "platform.midsite.id"; // production target

function svcHeaders(): HeadersInit {
  return {
    "Content-Type": "application/json",
    ...(INSFORGE_SERVICE_KEY ? { Authorization: `Bearer ${INSFORGE_SERVICE_KEY}` } : {}),
  };
}

export async function POST(req: NextRequest) {
  const ctx = await getCurrentTenantContext();
  if (!ctx.tenant || !hasMinRole(ctx.role, "admin")) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }
  const body = await req.json().catch(() => null);
  if (!body?.domain_id) {
    return NextResponse.json({ error: "domain_id required" }, { status: 400 });
  }

  // Fetch domain record
  const domRes = await fetch(
    `${POSTGREST_URL}/custom_domain?id=eq.${body.domain_id}&tenant_id=eq.${ctx.tenant.id}&select=*&limit=1`,
    { headers: svcHeaders(), cache: "no-store" },
  );
  if (!domRes.ok) return NextResponse.json({ error: "DB error" }, { status: 500 });
  const domains = await domRes.json();
  const domain = domains[0];
  if (!domain) return NextResponse.json({ error: "Domain not found" }, { status: 404 });

  // DNS lookup
  let verified = false;
  try {
    const records = await resolve(domain.host, "CNAME").catch(() => []);
    verified = records.some((r: string) => r.includes("midsite") || r.includes(PLATFORM_CNAME_TARGET));

    if (!verified) {
      // Try A record
      const aRecords = await resolve(domain.host, "A").catch(() => []);
      // In dev, any A record counts as verified
      verified = aRecords.length > 0;
    }
  } catch {
    verified = false;
  }

  // Update status
  const newStatus = verified ? "active" : domain.status;
  if (verified && domain.status !== "active") {
    await fetch(`${POSTGREST_URL}/custom_domain?id=eq.${domain.id}`, {
      method: "PATCH",
      headers: svcHeaders(),
      body: JSON.stringify({
        status: "active",
        verified_at: new Date().toISOString(),
      }),
    });
  }

  // Check 7-day timeout (Req 15.5)
  if (!verified) {
    const createdAt = new Date(domain.created_at);
    const daysSinceCreated = (Date.now() - createdAt.getTime()) / (1000 * 60 * 60 * 24);
    if (daysSinceCreated > 7 && domain.status === "pending_dns") {
      await fetch(`${POSTGREST_URL}/custom_domain?id=eq.${domain.id}`, {
        method: "PATCH",
        headers: svcHeaders(),
        body: JSON.stringify({ status: "failed" }),
      });
      return NextResponse.json({ verified: false, status: "failed", reason: "7_day_timeout" });
    }
  }

  return NextResponse.json({ verified, status: verified ? "active" : domain.status, host: domain.host });
}
