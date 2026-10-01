"use client";

import { useState, useTransition } from "react";
import Link from "next/link";
import { formatRupiah } from "@/lib/utils";

interface OrderResult {
  id: string;
  status: string;
  total_idr: number;
  created_at: string;
  customer_email: string;
  customer_phone?: string;
}

const STATUS_LABEL: Record<string, { text: string; color: string }> = {
  pending_payment: { text: "Menunggu Pembayaran", color: "text-secondary" },
  paid: { text: "Pembayaran Berhasil", color: "text-tertiary" },
  packed: { text: "Sedang Dikemas", color: "text-primary" },
  shipped: { text: "Sedang Dikirim", color: "text-primary" },
  delivered: { text: "Telah Diterima", color: "text-tertiary" },
  cancelled: { text: "Dibatalkan", color: "text-error" },
  refunded: { text: "Dikembalikan", color: "text-error" },
};

export default function TrackForm({ tenantId }: { tenantId: string }) {
  const [email, setEmail] = useState("");
  const [phone, setPhone] = useState("");
  const [orderId, setOrderId] = useState("");
  const [orders, setOrders] = useState<OrderResult[]>([]);
  const [error, setError] = useState<string | null>(null);
  const [isPending, startTransition] = useTransition();

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setOrders([]);
    if (!email.trim() && !phone.trim()) {
      setError("Email atau nomor HP wajib diisi.");
      return;
    }
    startTransition(async () => {
      const params = new URLSearchParams();
      if (email.trim()) params.set("email", email.trim());
      if (phone.trim()) params.set("phone", phone.trim());
      if (orderId.trim()) params.set("order_id", orderId.trim());

      const res = await fetch(`/api/track?${params.toString()}`);
      if (!res.ok) {
        setError("Pesanan tidak ditemukan. Pastikan email atau nomor HP yang digunakan benar.");
        return;
      }
      const data = await res.json();
      if (!data.orders || data.orders.length === 0) {
        setError("Tidak ada pesanan ditemukan untuk data ini.");
        return;
      }
      setOrders(data.orders);
    });
  }

  return (
    <div className="mt-8">
      <form onSubmit={handleSubmit} className="space-y-4 text-left">
        <div className="flex flex-col gap-2">
          <label className="text-body-md font-semibold text-on-surface">Email</label>
          <input
            type="email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            className="w-full px-4 py-3 rounded-xl border border-outline-variant bg-surface-container-lowest text-body-md focus:outline-none focus:ring-2 focus:ring-primary transition-all"
            placeholder="Email yang digunakan saat checkout"
          />
        </div>
        <div className="flex flex-col gap-2">
          <label className="text-body-md font-semibold text-on-surface">
            Nomor HP <span className="text-on-surface-variant font-normal">(opsional jika email diisi)</span>
          </label>
          <input
            type="tel"
            value={phone}
            onChange={(e) => setPhone(e.target.value)}
            className="w-full px-4 py-3 rounded-xl border border-outline-variant bg-surface-container-lowest text-body-md focus:outline-none focus:ring-2 focus:ring-primary transition-all"
            placeholder="08xxxxxxxxxx"
          />
          <p className="text-label-sm text-on-surface-variant">
            Isi email atau nomor HP. Salah satu wajib diisi.
          </p>
        </div>
        <div className="flex flex-col gap-2">
          <label className="text-body-md font-semibold text-on-surface">
            Nomor Pesanan <span className="text-on-surface-variant font-normal">(opsional)</span>
          </label>
          <input
            type="text"
            value={orderId}
            onChange={(e) => setOrderId(e.target.value)}
            className="w-full px-4 py-3 rounded-xl border border-outline-variant bg-surface-container-lowest text-body-md font-mono focus:outline-none focus:ring-2 focus:ring-primary transition-all"
            placeholder="Kosongkan untuk lihat semua pesanan"
          />
        </div>
        <button
          type="submit"
          disabled={isPending}
          className="w-full bg-primary text-on-primary text-body-md font-semibold py-3.5 rounded-full hover:bg-primary-container transition-all shadow-card disabled:opacity-50"
        >
          {isPending ? "Mencari..." : "Lacak Pesanan"}
        </button>
      </form>

      {error && (
        <div className="mt-6 p-4 rounded-xl border border-error/30 bg-error-container/20 text-body-md text-on-error-container">
          {error}
        </div>
      )}

      {orders.length > 0 && (
        <div className="mt-6 space-y-3">
          <h3 className="text-title-md text-on-surface font-semibold text-left">
            {orders.length} pesanan ditemukan
          </h3>
          {orders.map((order) => {
            const status = STATUS_LABEL[order.status] ?? { text: order.status, color: "text-on-surface" };
            return (
              <Link
                key={order.id}
                href={`/order/${order.id}` as never}
                className="block p-4 rounded-xl border border-outline-variant/20 bg-surface-container-lowest shadow-card hover:border-primary/30 hover:shadow-md transition-all text-left"
              >
                <div className="flex items-center justify-between mb-2">
                  <span className="font-mono text-label-sm text-on-surface-variant">
                    #{order.id.slice(0, 8).toUpperCase()}
                  </span>
                  <span className={`text-label-sm font-semibold ${status.color}`}>
                    {status.text}
                  </span>
                </div>
                <div className="flex items-center justify-between">
                  <span className="text-body-md font-semibold text-on-surface">
                    {formatRupiah(order.total_idr)}
                  </span>
                  <span className="text-label-sm text-on-surface-variant">
                    {new Date(order.created_at).toLocaleDateString("id-ID", {
                      day: "numeric",
                      month: "short",
                      year: "numeric",
                      hour: "2-digit",
                      minute: "2-digit",
                    })}
                  </span>
                </div>
              </Link>
            );
          })}
        </div>
      )}
    </div>
  );
}
