// Order fulfillment detail (ref: order_fulfillment_tracking)
import Link from "next/link";
import { notFound } from "next/navigation";
import { fetchAdminOrderById, fetchAdminOrderItems, syncOrderPaymentStatus } from "@/lib/insforge-orders-detail";
import { formatRupiah } from "@/lib/utils";
import { processReturnAction, transitionOrderAction } from "./actions";

const STATUS_FLOW = ["pending_payment", "paid", "packed", "shipped", "delivered"];
const STATUS_LABELS: Record<string, string> = {
  pending_payment: "Menunggu Bayar",
  paid: "Dibayar",
  packed: "Dikemas",
  shipped: "Dikirim",
  delivered: "Diterima",
  cancelled: "Dibatalkan",
  refunded: "Dikembalikan",
};

const NEXT_ACTIONS: Record<string, Array<{ label: string; status: string; variant: "primary" | "destructive" }>> = {
  pending_payment: [
    { label: "Tandai Paid", status: "paid", variant: "primary" },
    { label: "Batalkan", status: "cancelled", variant: "destructive" },
  ],
  paid: [
    { label: "Tandai Packed", status: "packed", variant: "primary" },
    { label: "Batalkan", status: "cancelled", variant: "destructive" },
  ],
  packed: [{ label: "Tandai Shipped", status: "shipped", variant: "primary" }],
  shipped: [{ label: "Tandai Delivered", status: "delivered", variant: "primary" }],
};

export default async function OrderDetailAdminPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  // Sync payment status from Midtrans if still pending (fixes stale status issue)
  await syncOrderPaymentStatus(id);
  const order = await fetchAdminOrderById(id);
  if (!order) notFound();
  const items = await fetchAdminOrderItems(id);
  const returnResponse = await fetch(
    `${process.env.POSTGREST_URL ?? "http://localhost:5430"}/return_request?order_id=eq.${encodeURIComponent(id)}&tenant_id=eq.${encodeURIComponent(order.tenant_id)}&select=*&limit=1`,
    { headers: process.env.INSFORGE_SERVICE_KEY ? { Authorization: `Bearer ${process.env.INSFORGE_SERVICE_KEY}` } : {}, cache: "no-store" },
  );
  const returnRequest = returnResponse.ok ? (await returnResponse.json())[0] : null;
  const actions = NEXT_ACTIONS[order.status] ?? [];
  const currentIdx = STATUS_FLOW.indexOf(order.status);

  return (
    <div className="flex flex-col gap-6">
      <Link href="/orders" className="text-body-md text-primary hover:underline flex items-center gap-1 w-fit">
        <span className="material-symbols-outlined text-[18px]">arrow_back</span>
        Kembali ke daftar pesanan
      </Link>

      {/* Header */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h1 className="text-headline-md text-on-surface">Order #{order.id.slice(0, 8).toUpperCase()}</h1>
          <p className="text-body-md text-on-surface-variant mt-1">
            {new Date(order.created_at).toLocaleString("id-ID")} - {order.customer_name || order.customer_email}
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <Link
            href={`/orders/${order.id}/label` as never}
            className="inline-flex items-center gap-2 px-5 py-2.5 rounded-full border border-outline-variant text-body-md font-semibold text-on-surface hover:bg-surface-container transition-all"
          >
            <span className="material-symbols-outlined text-[18px]">print</span>
            Print Label
          </Link>
          {actions.map((a) => (
            <form key={a.status} action={transitionOrderAction}>
              <input type="hidden" name="order_id" value={order.id} />
              <input type="hidden" name="next_status" value={a.status} />
              <button
                type="submit"
                className={`px-5 py-2.5 rounded-full text-body-md font-semibold transition-all ${
                  a.variant === "destructive"
                    ? "border border-error text-error hover:bg-error-container/20"
                    : "bg-primary text-on-primary hover:bg-primary-container shadow-card"
                }`}
              >
                {a.label}
              </button>
            </form>
          ))}
        </div>
      </div>

      {returnRequest && (
        <section className="rounded-2xl border border-secondary/20 bg-surface-container-lowest p-6 shadow-card">
          <div className="flex flex-wrap items-start justify-between gap-4">
            <div>
              <h2 className="text-title-lg font-semibold">Permintaan Retur</h2>
              <p className="mt-1 text-body-sm text-on-surface-variant">Status: <strong className="capitalize text-secondary">{String(returnRequest.status).replaceAll("_", " ")}</strong></p>
            </div>
            <span className="rounded-full bg-secondary/10 px-3 py-1 text-label-sm font-semibold text-secondary">{returnRequest.reason}</span>
          </div>
          <p className="mt-4 rounded-xl bg-surface-container-low p-4 text-body-md">{returnRequest.details}</p>
          {returnRequest.merchant_note && <p className="mt-3 text-body-sm text-on-surface-variant"><strong>Catatan sebelumnya:</strong> {returnRequest.merchant_note}</p>}
          {!["rejected", "refunded"].includes(returnRequest.status) && (
            <form action={processReturnAction} className="mt-4 grid gap-3 md:grid-cols-[minmax(0,1fr)_auto]">
              <input type="hidden" name="order_id" value={order.id} />
              <input type="hidden" name="request_id" value={returnRequest.id} />
              <textarea name="merchant_note" rows={2} placeholder="Catatan atau instruksi pengembalian..." className="rounded-xl border border-outline-variant px-4 py-3" />
              <div className="flex flex-wrap items-center gap-2">
                {returnRequest.status === "requested" && <><button name="status" value="approved" className="rounded-full bg-primary px-5 py-2.5 font-semibold text-on-primary">Setujui</button><button name="status" value="rejected" className="rounded-full border border-error px-5 py-2.5 font-semibold text-error">Tolak</button></>}
                {returnRequest.status === "approved" && <button name="status" value="received" className="rounded-full bg-primary px-5 py-2.5 font-semibold text-on-primary">Barang Diterima</button>}
                {returnRequest.status === "received" && <button name="status" value="refunded" className="rounded-full bg-secondary px-5 py-2.5 font-semibold text-on-secondary">Tandai Refund</button>}
              </div>
            </form>
          )}
        </section>
      )}

      {/* Status timeline */}
      <div className="bg-surface-container-lowest rounded-2xl border border-outline-variant/20 p-6 shadow-card">
        <h2 className="text-title-lg text-on-surface mb-6 flex items-center gap-2">
          <span className="material-symbols-outlined text-primary">timeline</span>
          Status Fulfillment
        </h2>
        <div className="flex items-center justify-between">
          {STATUS_FLOW.map((s, i) => {
            const done = i <= currentIdx;
            const isCurrent = i === currentIdx;
            return (
              <div key={s} className="flex flex-col items-center flex-1 relative">
                {i > 0 && (
                  <div className={`absolute top-4 right-1/2 w-full h-0.5 -translate-y-1/2 ${done ? "bg-primary" : "bg-outline-variant"}`} />
                )}
                <div className={`relative z-10 w-8 h-8 rounded-full flex items-center justify-center text-label-sm font-label font-bold ${
                  done ? "bg-primary text-on-primary" : "bg-surface-container-high text-on-surface-variant border border-outline-variant"
                } ${isCurrent ? "ring-4 ring-primary/20" : ""}`}>
                  {done && i < currentIdx ? (
                    <span className="material-symbols-outlined text-[16px]">check</span>
                  ) : (
                    <span className="text-[10px]">{i + 1}</span>
                  )}
                </div>
                <span className={`mt-2 text-label-sm font-label text-center ${isCurrent ? "text-primary font-bold" : "text-on-surface-variant"}`}>
                  {STATUS_LABELS[s] ?? s}
                </span>
              </div>
            );
          })}
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Items */}
        <div className="lg:col-span-2 bg-surface-container-lowest rounded-2xl border border-outline-variant/20 p-6 shadow-card">
          <h2 className="text-title-lg text-on-surface mb-4 flex items-center gap-2">
            <span className="material-symbols-outlined text-primary text-[20px]">receipt_long</span>
            Item Pesanan
          </h2>
          <ul className="divide-y divide-outline-variant/30">
            {items.map((it) => (
              <li key={it.id} className="flex items-center justify-between py-4">
                <div className="flex items-center gap-4">
                  <div className="w-12 h-12 rounded-lg bg-surface-container-high flex items-center justify-center flex-shrink-0">
                    <span className="material-symbols-outlined text-[20px] text-outline-variant">image</span>
                  </div>
                  <div>
                    <p className="text-body-md font-semibold text-on-surface">{it.product_title}</p>
                    <p className="text-label-sm font-label text-on-surface-variant">{it.variant_title || it.sku} x {it.quantity}</p>
                  </div>
                </div>
                <span className="text-body-md font-semibold text-on-surface">{formatRupiah(it.unit_price_idr * it.quantity)}</span>
              </li>
            ))}
          </ul>
        </div>

        {/* Summary + Customer */}
        <div className="space-y-6">
          <div className="bg-surface-container-lowest rounded-2xl border border-outline-variant/20 p-6 shadow-card">
            <h2 className="text-title-lg text-on-surface mb-4">Ringkasan</h2>
            <dl className="space-y-3 text-body-md">
              <div className="flex justify-between"><dt className="text-on-surface-variant">Subtotal</dt><dd className="font-medium">{formatRupiah(order.subtotal_idr)}</dd></div>
              <div className="flex justify-between"><dt className="text-on-surface-variant">Ongkir</dt><dd className="font-medium">{formatRupiah(order.shipping_cost_idr)}</dd></div>
              {order.voucher_discount_idr > 0 && <div className="flex justify-between text-tertiary"><dt>Voucher</dt><dd>-{formatRupiah(order.voucher_discount_idr)}</dd></div>}
              <div className="h-px bg-outline-variant/50" />
              <div className="flex justify-between text-body-lg"><dt className="font-semibold">Total</dt><dd className="font-bold text-secondary">{formatRupiah(order.total_idr)}</dd></div>
            </dl>
          </div>

          <div className="bg-surface-container-lowest rounded-2xl border border-outline-variant/20 p-6 shadow-card">
            <h2 className="text-title-lg text-on-surface mb-4 flex items-center gap-2">
              <span className="material-symbols-outlined text-primary text-[20px]">person</span>
              Customer
            </h2>
            <div className="space-y-2 text-body-md">
              <p className="text-on-surface font-medium">{order.customer_name || "-"}</p>
              <p className="text-on-surface-variant">{order.customer_email}</p>
              {order.customer_phone && <p className="text-on-surface-variant">{order.customer_phone}</p>}
              {(order.shipping_address || order.shipping_city || order.shipping_postal_code) && (
                <p className="text-on-surface-variant leading-relaxed">
                  {[order.shipping_address, order.shipping_village, order.shipping_district, order.shipping_city, order.shipping_province, order.shipping_postal_code].filter(Boolean).join(", ")}
                </p>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
