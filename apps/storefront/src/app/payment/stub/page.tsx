// Halaman stub untuk simulasi pembayaran tanpa Midtrans kredensial.
// Berfungsi seperti Snap landing page sandbox: user klik "Bayar" → status
// order berubah ke "paid".

import Link from "next/link";
import { Button, Card, CardContent, CardHeader, CardTitle } from "@midsite/shared/ui";
import { formatRupiah } from "@/lib/utils";
import { fetchOrderById } from "@/lib/orders";
import { simulatePaidAction } from "@/app/actions/payment-stub";
import { notFound, redirect } from "next/navigation";
import { getTenantFromHeaders } from "@/lib/tenant";

interface Props {
  searchParams: Promise<{ order_id?: string; status?: string }>;
}

export default async function StubPaymentPage({ searchParams }: Props) {
  if (process.env.NODE_ENV === "production") notFound();
  const sp = await searchParams;
  const orderId = sp.order_id;
  if (!orderId) notFound();

  const { tenantId } = await getTenantFromHeaders();
  if (!tenantId) notFound();
  const order = await fetchOrderById(orderId, tenantId);
  if (!order) notFound();

  if (sp.status === "paid") {
    redirect(`/order/${orderId}` as never);
  }

  return (
    <main className="mx-auto max-w-xl px-4 py-10">
      <Link href="/cart" className="text-sm text-gray-500 underline">
        ← Kembali
      </Link>
      <Card className="mt-4">
        <CardHeader>
          <CardTitle>Demo pembayaran (stub)</CardTitle>
        </CardHeader>
        <CardContent>
          <p className="text-sm text-gray-600">
            Kredensial Midtrans belum diset, jadi kami serve stub yang akan
            menandai order sebagai <strong>paid</strong> tanpa transaksi real.
            Production akan pakai Midtrans Snap UI.
          </p>
          <dl className="mt-4 space-y-1 text-sm">
            <div className="flex justify-between">
              <dt>Order ID</dt>
              <dd className="font-mono text-xs">{order.id}</dd>
            </div>
            <div className="flex justify-between">
              <dt>Status</dt>
              <dd>{order.status}</dd>
            </div>
            <div className="flex justify-between border-t pt-2 font-semibold">
              <dt>Total</dt>
              <dd>{formatRupiah(order.total_idr)}</dd>
            </div>
          </dl>
          {order.status === "pending_payment" ? (
            <form action={simulatePaidAction} className="mt-6">
              <input type="hidden" name="order_id" value={order.id} />
              <Button type="submit" className="w-full">
                Simulasikan Pembayaran Berhasil
              </Button>
            </form>
          ) : (
            <Link href={`/order/${order.id}` as never}>
              <Button className="mt-6 w-full">Lihat status order</Button>
            </Link>
          )}
        </CardContent>
      </Card>
    </main>
  );
}
