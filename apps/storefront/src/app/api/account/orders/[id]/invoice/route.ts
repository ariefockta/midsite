import { NextRequest, NextResponse } from "next/server";
import { getCustomerSession } from "@/lib/customer-session";
import { formatRupiah } from "@/lib/utils";
import { serviceHeaders } from "@/lib/postgrest-service";

const POSTGREST_URL = process.env.POSTGREST_URL ?? "http://localhost:5430";

function escapeHtml(value: unknown): string {
  return String(value ?? "").replace(/[&<>"']/g, (char) => ({
    "&": "&amp;", "<": "&lt;", ">": "&gt;", "\"": "&quot;", "'": "&#039;",
  })[char] ?? char);
}

export async function GET(_request: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const session = await getCustomerSession();
  if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  const { id } = await params;
  const [orderResponse, itemsResponse, tenantResponse] = await Promise.all([
    fetch(`${POSTGREST_URL}/order?id=eq.${encodeURIComponent(id)}&tenant_id=eq.${session.tenantId}&customer_email=eq.${encodeURIComponent(session.email)}&select=*&limit=1`, { headers: serviceHeaders(), cache: "no-store" }),
    fetch(`${POSTGREST_URL}/order_item?order_id=eq.${encodeURIComponent(id)}&tenant_id=eq.${session.tenantId}&select=*`, { headers: serviceHeaders(), cache: "no-store" }),
    fetch(`${POSTGREST_URL}/tenant?id=eq.${session.tenantId}&select=name,subdomain&limit=1`, { headers: serviceHeaders(), cache: "no-store" }),
  ]);
  const order = orderResponse.ok ? (await orderResponse.json())[0] : null;
  if (!order) return NextResponse.json({ error: "Invoice tidak ditemukan" }, { status: 404 });
  const items = itemsResponse.ok ? await itemsResponse.json() : [];
  const tenant = tenantResponse.ok ? (await tenantResponse.json())[0] : null;
  const itemRows = items.map((item: { product_title: string; variant_title: string; quantity: number; unit_price_idr: number }) => `
    <tr><td>${escapeHtml(item.product_title)}<small>${escapeHtml(item.variant_title)}</small></td><td>${item.quantity}</td><td>${formatRupiah(item.unit_price_idr)}</td><td>${formatRupiah(item.unit_price_idr * item.quantity)}</td></tr>
  `).join("");
  const html = `<!doctype html><html lang="id"><head><meta charset="utf-8"><title>Invoice ${escapeHtml(id)}</title><style>
    body{font-family:Arial,sans-serif;color:#172d30;max-width:850px;margin:40px auto;padding:0 24px}header{display:flex;justify-content:space-between;border-bottom:3px solid #006d77;padding-bottom:20px}.muted{color:#667779}table{width:100%;border-collapse:collapse;margin-top:28px}th,td{padding:12px;border-bottom:1px solid #dde5e5;text-align:left}th{background:#f2f7f7}small{display:block;color:#667779;margin-top:4px}.summary{margin-left:auto;margin-top:24px;width:330px}.summary div{display:flex;justify-content:space-between;padding:7px}.total{font-size:20px;font-weight:bold;border-top:2px solid #172d30}.footer{margin-top:48px;text-align:center;color:#667779;font-size:12px}@media print{body{margin:0}}
  </style></head><body><header><div><h1>${escapeHtml(tenant?.name ?? "Toko")}</h1><p class="muted">${escapeHtml(tenant?.subdomain ?? "")}</p></div><div><h2>INVOICE</h2><p>#${escapeHtml(id.slice(0, 8).toUpperCase())}</p><p class="muted">${new Date(order.created_at).toLocaleDateString("id-ID")}</p></div></header>
  <section><h3>Ditagihkan kepada</h3><p>${escapeHtml(order.customer_name)}<br>${escapeHtml(order.customer_email)}<br>${escapeHtml(order.customer_phone)}</p></section>
  <table><thead><tr><th>Produk</th><th>Qty</th><th>Harga</th><th>Jumlah</th></tr></thead><tbody>${itemRows}</tbody></table>
  <div class="summary"><div><span>Subtotal</span><b>${formatRupiah(order.subtotal_idr)}</b></div><div><span>Ongkir</span><b>${formatRupiah(order.shipping_cost_idr)}</b></div>${order.voucher_discount_idr > 0 ? `<div><span>Voucher</span><b>-${formatRupiah(order.voucher_discount_idr)}</b></div>` : ""}<div class="total"><span>Total</span><span>${formatRupiah(order.total_idr)}</span></div></div>
  <p class="footer">Invoice dibuat otomatis oleh Midsite. Status pembayaran: ${escapeHtml(order.status)}</p></body></html>`;
  return new NextResponse(html, {
    headers: {
      "Content-Type": "text/html; charset=utf-8",
      "Content-Disposition": `attachment; filename="invoice-${id.slice(0, 8)}.html"`,
      "Cache-Control": "private, no-store",
    },
  });
}
