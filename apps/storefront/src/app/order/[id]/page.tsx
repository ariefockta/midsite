import Link from "next/link";
import { notFound } from "next/navigation";
import { fetchOrderById, fetchOrderItems } from "@/lib/orders";
import { formatRupiah } from "@/lib/utils";
import { PayButton } from "./pay-button";
import { syncPaymentStatus } from "@/lib/midtrans-status";
import { getCustomerSession } from "@/lib/customer-session";
import { requestReturnAction } from "./actions";
import { hasOrderAccess } from "@/lib/order-access";
import { serviceHeaders } from "@/lib/postgrest-service";
import { getManualPaymentSettings } from "@/lib/manual-payment";
import { getTenantFromHeaders } from "@/lib/tenant";

const MIDTRANS_CLIENT_KEY = process.env.MIDTRANS_CLIENT_KEY ?? "";
const MIDTRANS_IS_SANDBOX = process.env.MIDTRANS_IS_PRODUCTION !== "true";

const STATUS_CONFIG: Record<string, { label: string; icon: string; color: string }> = {
  pending_payment: { label: "Menunggu Pembayaran", icon: "schedule", color: "text-secondary" },
  paid: { label: "Pembayaran Berhasil", icon: "check_circle", color: "text-tertiary" },
  packed: { label: "Dikemas", icon: "inventory_2", color: "text-primary" },
  shipped: { label: "Sedang Dikirim", icon: "local_shipping", color: "text-primary" },
  delivered: { label: "Diterima", icon: "done_all", color: "text-tertiary" },
  cancelled: { label: "Dibatalkan", icon: "cancel", color: "text-error" },
  refunded: { label: "Dikembalikan", icon: "undo", color: "text-error" },
};

export default async function OrderDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  // Resolve current tenant from request header (set by middleware from subdomain).
  // An order page with no resolved tenant must not render.
  const { tenantId } = await getTenantFromHeaders();
  if (!tenantId) notFound();
  // Fetch the order scoped to the current tenant BEFORE any side-effect.
  const order = await fetchOrderById(id, tenantId);
  if (!order) notFound();
  // Authorize the viewer BEFORE triggering the Midtrans status sync side-effect.
  const session = await getCustomerSession();
  const ownsOrder = Boolean(session && session.tenantId === order.tenant_id && session.email.toLowerCase() === order.customer_email.toLowerCase());
  const authorized = ownsOrder || await hasOrderAccess(id);
  if (!authorized) notFound();
  // Now that the viewer is authorized, sync payment status from Midtrans if still
  // pending. syncPaymentStatus returns the current/updated status; reflect it on
  // the already-fetched order so "pending -> paid" updates immediately in the UI.
  const syncedStatus = await syncPaymentStatus(id);
  if (syncedStatus) order.status = syncedStatus;
  const items = await fetchOrderItems(id);
  const returnResponse = ownsOrder
    ? await fetch(`${process.env.POSTGREST_URL ?? "http://localhost:5430"}/return_request?order_id=eq.${encodeURIComponent(id)}&customer_id=eq.${session!.id}&select=*&limit=1`, { headers: serviceHeaders(), cache: "no-store" })
    : null;
  const returnRequest = returnResponse?.ok ? (await returnResponse.json())[0] : null;
  const cfg = STATUS_CONFIG[order.status] ?? { label: order.status, icon: "info", color: "text-on-surface" };
  const isManualPayment = String(order.payment_provider_token ?? "").startsWith("MANUAL-");
  const manualPayment = isManualPayment ? await getManualPaymentSettings(order.tenant_id) : null;

  return (
    <main className="flex-grow bg-surface">
      <div className="max-w-container mx-auto px-margin-mobile md:px-margin-desktop py-8 md:py-12">
        <Link href="/" className="text-body-md text-primary hover:underline flex items-center gap-1 mb-6">
          <span className="material-symbols-outlined text-[18px]">arrow_back</span>
          Kembali ke toko
        </Link>

        {/* Status banner */}
        <div className="bg-surface-container-lowest rounded-2xl border border-outline-variant/20 p-6 md:p-8 shadow-card mb-6">
          <div className="flex items-center gap-4 mb-4">
            <span className={`material-symbols-outlined text-[40px] ${cfg.color}`}>
              {cfg.icon}
            </span>
            <div>
              <h1 className="text-headline-md text-on-surface">{cfg.label}</h1>
              <p className="text-body-md text-on-surface-variant">
                Order #{order.id.slice(0, 8).toUpperCase()}
              </p>
            </div>
          </div>

          {order.status === "pending_payment" && !isManualPayment && (
            <PayButton
              orderId={order.id}
              paymentToken={order.payment_provider_token ?? null}
              paymentUrl={order.payment_provider_url ?? null}
              midtransClientKey={MIDTRANS_CLIENT_KEY}
              isSandbox={MIDTRANS_IS_SANDBOX}
            />
          )}
          {order.status === "pending_payment" && isManualPayment && manualPayment && (
            <div className="mt-4 rounded-2xl border border-secondary/20 bg-secondary-container/10 p-4 text-body-md text-on-surface">
              <p className="font-semibold">Instruksi pembayaran manual</p>
              {manualPayment.paymentMethods.length > 0 ? (
                <div className="mt-3 space-y-3">
                  {manualPayment.paymentMethods.map((method) => (
                    <div key={method.id} className="rounded-xl border border-outline-variant/20 bg-surface-container-lowest p-3">
                      <p className="font-semibold">{method.label || (method.type === "qris" ? "QRIS" : "Transfer Bank")}</p>
                      {method.type === "qris" ? (
                        <p className="mt-1 text-on-surface-variant">{method.qrisLabel}</p>
                      ) : (
                        <>
                          <p className="mt-1 text-on-surface-variant">{method.bankName} {method.accountNumber}</p>
                          {method.accountHolder && <p className="text-on-surface-variant">a.n. {method.accountHolder}</p>}
                        </>
                      )}
                    </div>
                  ))}
                </div>
              ) : (
                <>
                  {(manualPayment.bankName || manualPayment.accountNumber || manualPayment.accountHolder) && (
                    <p className="mt-2">
                      {manualPayment.bankName} {manualPayment.accountNumber}
                      {manualPayment.accountHolder ? ` a.n. ${manualPayment.accountHolder}` : ""}
                    </p>
                  )}
                  {manualPayment.qrisLabel && <p className="mt-1">QRIS: {manualPayment.qrisLabel}</p>}
                </>
              )}
              <p className="mt-2 whitespace-pre-line text-on-surface-variant">{manualPayment.instructions}</p>
              <p className="mt-3 text-label-sm text-on-surface-variant">
                Setelah pembayaran diterima, admin toko akan menandai pesanan sebagai dibayar.
              </p>
            </div>
          )}
          {ownsOrder && (
            <a href={`/api/account/orders/${order.id}/invoice`} className="mt-3 inline-flex items-center gap-2 rounded-full border border-outline-variant px-5 py-2.5 font-semibold text-on-surface hover:bg-surface-container">
              <span className="material-symbols-outlined text-[18px]">download</span>
              Unduh Invoice
            </a>
          )}
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          {/* Items */}
          <div className="lg:col-span-2 bg-surface-container-lowest rounded-2xl border border-outline-variant/20 p-6 shadow-card">
            <h2 className="text-title-lg text-on-surface mb-4 flex items-center gap-2">
              <span className="material-symbols-outlined text-primary text-[20px]">receipt_long</span>
              Detail Pesanan
            </h2>
            <ul className="divide-y divide-outline-variant/30">
              {items.map((it) => (
                <li key={it.id} className="flex justify-between py-4">
                  <div>
                    <p className="text-body-lg text-on-surface font-medium">{it.product_title}</p>
                    <p className="text-body-md text-on-surface-variant">
                      {it.variant_title || it.sku} × {it.quantity}
                    </p>
                  </div>
                  <span className="text-body-lg text-on-surface font-medium">
                    {formatRupiah(it.unit_price_idr * it.quantity)}
                  </span>
                </li>
              ))}
            </ul>
          </div>

          {/* Summary */}
          <div className="bg-surface-container-lowest rounded-2xl border border-outline-variant/20 p-6 shadow-card h-fit">
            <h2 className="text-title-lg text-on-surface mb-4">Ringkasan</h2>
            <dl className="space-y-3 text-body-md">
              <div className="flex justify-between">
                <dt className="text-on-surface-variant">Subtotal</dt>
                <dd className="text-on-surface font-medium">{formatRupiah(order.subtotal_idr)}</dd>
              </div>
              <div className="flex justify-between">
                <dt className="text-on-surface-variant">Ongkir</dt>
                <dd className="text-on-surface font-medium">{formatRupiah(order.shipping_cost_idr)}</dd>
              </div>
              {order.voucher_discount_idr > 0 && (
                <div className="flex justify-between text-tertiary">
                  <dt>Voucher</dt>
                  <dd>-{formatRupiah(order.voucher_discount_idr)}</dd>
                </div>
              )}
              <div className="h-px bg-outline-variant/50" />
              <div className="flex justify-between text-body-lg">
                <dt className="text-on-surface font-semibold">Total</dt>
                <dd className="text-secondary font-bold">{formatRupiah(order.total_idr)}</dd>
              </div>
            </dl>

            <div className="mt-6 pt-4 border-t border-outline-variant/30">
              <p className="text-label-sm font-label text-on-surface-variant">
                Email konfirmasi: {order.customer_email}
              </p>
            </div>
          </div>
        </div>

        {ownsOrder && order.status === "delivered" && (
          <section className="mt-6 rounded-2xl border border-outline-variant/20 bg-surface-container-lowest p-6 shadow-card">
            <h2 className="text-title-lg font-semibold text-on-surface">Retur atau Refund</h2>
            {returnRequest ? (
              <div className="mt-4 rounded-xl bg-surface-container-low p-4">
                <p className="font-semibold capitalize text-primary">Status: {String(returnRequest.status).replaceAll("_", " ")}</p>
                <p className="mt-2 text-body-md text-on-surface-variant">{returnRequest.details}</p>
                {returnRequest.merchant_note && <p className="mt-2 text-body-sm"><strong>Catatan merchant:</strong> {returnRequest.merchant_note}</p>}
              </div>
            ) : (
              <form action={requestReturnAction} className="mt-4 grid gap-4">
                <input type="hidden" name="order_id" value={order.id} />
                <select name="reason" required className="rounded-xl border border-outline-variant px-4 py-3">
                  <option value="">Pilih alasan</option><option>Produk rusak</option><option>Produk tidak sesuai</option><option>Ukuran tidak sesuai</option><option>Barang kurang</option><option>Lainnya</option>
                </select>
                <textarea name="details" required minLength={10} rows={4} placeholder="Jelaskan kondisi produk dan solusi yang diinginkan..." className="rounded-xl border border-outline-variant px-4 py-3" />
                <button className="w-fit rounded-full bg-primary px-6 py-3 font-semibold text-on-primary">Ajukan Retur</button>
              </form>
            )}
          </section>
        )}
      </div>
    </main>
  );
}
