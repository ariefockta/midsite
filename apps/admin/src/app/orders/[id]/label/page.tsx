import Link from "next/link";
import { notFound } from "next/navigation";
import { fetchAdminOrderById, fetchAdminOrderItems } from "@/lib/insforge-orders-detail";
import { PrintButton } from "./print-button";

export default async function ShippingLabelPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const order = await fetchAdminOrderById(id);
  if (!order) notFound();
  const items = await fetchAdminOrderItems(id);
  const recipientAddress = [order.shipping_address, order.shipping_village, order.shipping_district, order.shipping_city, order.shipping_province, order.shipping_postal_code]
    .filter(Boolean)
    .join(", ");
  const shippingMethod = [order.shipping_courier, order.shipping_service].filter(Boolean).join(" - ");

  return (
    <main className="min-h-screen bg-white text-black p-6 print:p-0">
      <div className="mx-auto max-w-3xl print:hidden mb-6 flex items-center justify-between">
        <Link href={`/orders/${order.id}` as never} className="text-primary hover:underline">
          Kembali ke order
        </Link>
        <PrintButton />
      </div>

      <section className="mx-auto max-w-3xl border-2 border-black p-6 print:max-w-none print:border print:p-5">
        <div className="flex items-start justify-between gap-4 border-b-2 border-black pb-4">
          <div>
            <p className="text-xs uppercase tracking-widest">Midsite Shipping Label</p>
            <h1 className="mt-1 text-2xl font-bold">Order #{order.id.slice(0, 8).toUpperCase()}</h1>
            <p className="mt-1 text-sm">{new Date(order.created_at).toLocaleString("id-ID")}</p>
          </div>
          <div className="text-right">
            <p className="text-xs uppercase tracking-widest">Kurir</p>
            <p className="mt-1 text-lg font-bold">{shippingMethod || "-"}</p>
          </div>
        </div>

        <div className="grid grid-cols-1 gap-5 py-5 md:grid-cols-2">
          <div className="border border-black p-4">
            <p className="text-xs font-bold uppercase tracking-widest">Penerima</p>
            <p className="mt-3 text-xl font-bold">{order.customer_name || "-"}</p>
            <p className="mt-1">{order.customer_phone || "-"}</p>
            <p className="mt-3 min-h-20 leading-relaxed">{recipientAddress || "-"}</p>
          </div>

          <div className="border border-black p-4">
            <p className="text-xs font-bold uppercase tracking-widest">Pengirim</p>
            <p className="mt-3 text-xl font-bold">Admin Toko</p>
            <p className="mt-1">Dicetak dari Midsite</p>
            <p className="mt-3 leading-relaxed">Lengkapi alamat pengirim sesuai operasional toko.</p>
          </div>
        </div>

        <div className="border-t-2 border-black pt-4">
          <p className="text-xs font-bold uppercase tracking-widest">Isi Paket</p>
          <ul className="mt-3 divide-y divide-black/30">
            {items.map((item) => (
              <li key={item.id} className="flex justify-between gap-4 py-2 text-sm">
                <span>{item.product_title} {item.variant_title ? `(${item.variant_title})` : ""}</span>
                <span className="font-bold">x{item.quantity}</span>
              </li>
            ))}
          </ul>
        </div>
      </section>
    </main>
  );
}
