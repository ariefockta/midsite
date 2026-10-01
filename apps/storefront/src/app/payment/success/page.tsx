// Halaman setelah user kembali dari Midtrans Snap (finish callback)
// URL: /payment/success?order_id=xxx&transaction_status=xxx
import Link from "next/link";
import { fetchOrderById } from "@/lib/orders";
import { formatRupiah } from "@/lib/utils";
import { syncPaymentStatus } from "@/lib/midtrans-status";
import { PaymentStatusPoller } from "./poller";
import { getTenantFromHeaders } from "@/lib/tenant";

interface Props {
  searchParams: Promise<{ order_id?: string; transaction_status?: string }>;
}

export default async function PaymentSuccessPage({ searchParams }: Props) {
  const sp = await searchParams;
  const orderId = sp.order_id;

  if (!orderId) {
    return (
      <main className="flex-grow flex items-center justify-center py-20">
        <p className="text-body-lg text-on-surface-variant">Order ID tidak ditemukan.</p>
      </main>
    );
  }

  // Sync payment status from Midtrans (with retry for sandbox delay)
  await syncPaymentStatus(orderId);

  const { tenantId } = await getTenantFromHeaders();
  const order = tenantId ? await fetchOrderById(orderId, tenantId) : null;

  return (
    <main className="flex-grow bg-surface">
      <div className="max-w-container mx-auto px-margin-mobile md:px-margin-desktop py-12 md:py-20">
        <div className="max-w-lg mx-auto text-center">
          {/* Auto-refresh if still pending */}
          {order?.status === "pending_payment" && (
            <PaymentStatusPoller orderId={orderId} />
          )}

          {/* Success icon */}
          <div className="w-20 h-20 rounded-full bg-tertiary-container/20 mx-auto flex items-center justify-center mb-6">
            <span className="material-symbols-outlined text-tertiary text-[48px] fill">
              {order?.status === "paid" ? "check_circle" : "hourglass_top"}
            </span>
          </div>

          <h1 className="text-headline-md text-on-surface">
            {order?.status === "paid" ? "Pembayaran Berhasil!" : "Pesanan Dibuat"}
          </h1>

          <p className="text-body-lg text-on-surface-variant mt-3">
            {order?.status === "paid"
              ? "Terima kasih! Pembayaran Anda telah dikonfirmasi."
              : "Pesanan Anda sedang diproses. Halaman ini akan otomatis memperbarui status pembayaran."}
          </p>

          {order && (
            <div className="mt-8 bg-surface-container-lowest rounded-2xl border border-outline-variant/20 p-6 shadow-card text-left">
              <dl className="space-y-3 text-body-md">
                <div className="flex justify-between">
                  <dt className="text-on-surface-variant">Order ID</dt>
                  <dd className="font-mono text-label-sm text-on-surface">#{order.id.slice(0, 8).toUpperCase()}</dd>
                </div>
                <div className="flex justify-between">
                  <dt className="text-on-surface-variant">Status</dt>
                  <dd className="font-medium text-on-surface capitalize">{order.status.replace("_", " ")}</dd>
                </div>
                <div className="flex justify-between">
                  <dt className="text-on-surface-variant">Total</dt>
                  <dd className="font-bold text-secondary">{formatRupiah(order.total_idr)}</dd>
                </div>
              </dl>
            </div>
          )}

          <div className="mt-8 flex flex-col sm:flex-row gap-3 justify-center">
            <Link
              href={`/order/${orderId}` as never}
              className="bg-primary text-on-primary text-body-md font-semibold px-8 py-3.5 rounded-full hover:bg-primary-container transition-all shadow-card"
            >
              Lihat Detail Pesanan
            </Link>
            <Link
              href="/track"
              className="border border-outline-variant text-on-surface text-body-md font-medium px-8 py-3.5 rounded-full hover:bg-surface-container transition-all"
            >
              Lacak Pesanan
            </Link>
            <Link
              href="/"
              className="border border-outline-variant text-on-surface text-body-md font-medium px-8 py-3.5 rounded-full hover:bg-surface-container transition-all"
            >
              Lanjut Belanja
            </Link>
          </div>

          <div className="mt-6 p-4 rounded-xl bg-surface-container-low border border-outline-variant/20">
            <p className="text-body-sm text-on-surface-variant">
              💡 Simpan <strong>Order ID</strong> dan <strong>email</strong> Anda untuk melacak pesanan kapan saja di menu <Link href="/track" className="text-primary underline">Lacak Pesanan</Link>.
            </p>
          </div>

          <p className="mt-6 text-label-sm font-label text-on-surface-variant">
            Email konfirmasi akan dikirim ke {order?.customer_email ?? "alamat email Anda"}.
          </p>
        </div>
      </div>
    </main>
  );
}
