// Voucher validation API — POST /api/voucher/validate
// Body: { tenant_id, code, subtotal_idr }
// Returns: { valid, discount_idr, reason? }

import { NextRequest, NextResponse } from "next/server";
import { applyVoucher, type Voucher } from "@midsite/domain";
import { TENANT_HEADER } from "@/lib/tenant";

const POSTGREST_URL = process.env.POSTGREST_URL ?? "http://localhost:5430";

export async function POST(req: NextRequest) {
  const body = await req.json().catch(() => null);
  if (!body) return NextResponse.json({ valid: false, reason: "invalid_body" }, { status: 400 });

  const { code, subtotal_idr } = body;
  const tenantId = req.headers.get(TENANT_HEADER);
  if (!tenantId || !code || subtotal_idr == null) {
    return NextResponse.json({ valid: false, reason: "missing_fields" }, { status: 400 });
  }

  // Fetch voucher from DB
  const res = await fetch(
    `${POSTGREST_URL}/voucher?tenant_id=eq.${encodeURIComponent(tenantId)}&code=eq.${encodeURIComponent(String(code).toUpperCase())}&select=*&limit=1`,
    { cache: "no-store" },
  );
  if (!res.ok) return NextResponse.json({ valid: false, reason: "db_error" }, { status: 500 });

  const rows = await res.json();
  if (rows.length === 0) {
    return NextResponse.json({ valid: false, reason: "not_found" });
  }

  const row = rows[0];
  const voucher: Voucher = {
    code: row.code,
    discountType: row.discount_type,
    discountValue: row.discount_value,
    minPurchaseIdr: row.min_purchase_idr ?? 0,
    maxDiscountIdr: row.max_discount_idr,
    startsAt: new Date(row.starts_at),
    endsAt: new Date(row.ends_at),
    usageLimit: row.usage_limit,
    usageCount: row.usage_count,
  };

  const result = applyVoucher(subtotal_idr, voucher, new Date());

  if (result.kind === "accepted") {
    return NextResponse.json({ valid: true, discount_idr: result.discountIdr });
  }
  return NextResponse.json({ valid: false, reason: result.reason });
}
