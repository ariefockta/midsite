import Link from "next/link";
import { notFound } from "next/navigation";
import { fetchOrderById, fetchOrderItems } from "@/lib/orders";
import { formatRupiah } from "@/lib/utils";
import { PayButton } from "./pay-button";
import { syncPaymentStatus } from "@/lib/midtrans-status";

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
  // Sync payment status from Midtrans if still pending
  await syncPaymentStatus(id);
  const order = await fetchOrderById(id);
  if (!order) notFound();
  const items = await fetchOrderItems(id);
  const cfg = STATUS_CONFIG[order.status] ?? { label: order.status, icon: "info", color: "text-on-surface" };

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

          {order.status === "pending_payment" && (
            <PayButton
              orderId={order.id}
              paymentToken={order.payment_provider_token ?? null}
              paymentUrl={order.payment_provider_url ?? null}
              midtransClientKey={MIDTRANS_CLIENT_KEY}
              isSandbox={MIDTRANS_IS_SANDBOX}
            />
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
      </div>
    </main>
  );
}
