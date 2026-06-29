"use client";

import { useEffect, useState } from "react";
import { useSearchParams } from "next/navigation";
import Link from "next/link";
import { syncPaymentStatus } from "./actions";

type PaymentStatus = "loading" | "paid" | "pending" | "failed";

export default function OnboardingSuccessPage() {
  const searchParams = useSearchParams();
  const orderId = searchParams.get("order_id") ?? "";
  const tenantId = searchParams.get("tenant_id") ?? "";
  const [status, setStatus] = useState<PaymentStatus>("loading");
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!orderId || !tenantId) {
      setStatus("failed");
      setError("Parameter tidak lengkap");
      return;
    }

    syncPaymentStatus(orderId, tenantId).then((res) => {
      if (res.status === "paid") {
        setStatus("paid");
      } else if (res.status === "pending") {
        setStatus("pending");
      } else {
        setStatus("failed");
        setError(res.error ?? "Pembayaran gagal");
      }
    });
  }, [orderId, tenantId]);

  return (
    <div className="min-h-screen bg-gradient-to-br from-surface to-surface-container-low flex items-center justify-center px-4 py-12">
      <div className="w-full max-w-md">
        <div className="bg-surface-container-lowest rounded-2xl border border-outline-variant/20 shadow-card p-8 text-center">
          {status === "loading" && (
            <div className="space-y-4 py-8">
              <div className="w-16 h-16 rounded-full bg-surface-container mx-auto flex items-center justify-center animate-pulse">
                <span className="material-symbols-outlined text-primary text-[32px]">sync</span>
              </div>
              <h1 className="text-headline-md text-on-surface">Memverifikasi Pembayaran...</h1>
              <p className="text-body-md text-on-surface-variant">
                Mohon tunggu sebentar.
              </p>
            </div>
          )}

          {status === "paid" && (
            <div className="space-y-6 py-8">
              <div className="w-20 h-20 rounded-full bg-tertiary-container/20 mx-auto flex items-center justify-center">
                <span className="material-symbols-outlined text-tertiary text-[40px] fill">check_circle</span>
              </div>
              <h1 className="text-headline-md text-on-surface">Toko Anda Siap!</h1>
              <p className="text-body-lg text-on-surface-variant">
                Pembayaran berhasil. Langganan Anda sudah aktif.
              </p>
              <div className="flex flex-col sm:flex-row gap-3 justify-center pt-4">
                <Link
                  href="/"
                  className="bg-primary text-on-primary text-body-md font-semibold px-8 py-3.5 rounded-full hover:bg-primary-container transition-all shadow-card"
                >
                  Buka Dashboard
                </Link>
              </div>
            </div>
          )}

          {status === "pending" && (
            <div className="space-y-6 py-8">
              <div className="w-20 h-20 rounded-full bg-tertiary-container/20 mx-auto flex items-center justify-center">
                <span className="material-symbols-outlined text-tertiary text-[40px]">schedule</span>
              </div>
              <h1 className="text-headline-md text-on-surface">Menunggu Konfirmasi Pembayaran</h1>
              <p className="text-body-lg text-on-surface-variant">
                Pembayaran Anda sedang diproses. Kami akan mengaktifkan langganan setelah pembayaran dikonfirmasi.
              </p>
              <div className="flex flex-col sm:flex-row gap-3 justify-center pt-4">
                <Link
                  href="/"
                  className="bg-primary text-on-primary text-body-md font-semibold px-8 py-3.5 rounded-full hover:bg-primary-container transition-all shadow-card"
                >
                  Buka Dashboard
                </Link>
              </div>
            </div>
          )}

          {status === "failed" && (
            <div className="space-y-6 py-8">
              <div className="w-20 h-20 rounded-full bg-error-container/20 mx-auto flex items-center justify-center">
                <span className="material-symbols-outlined text-error text-[40px]">cancel</span>
              </div>
              <h1 className="text-headline-md text-on-surface">Pembayaran Gagal</h1>
              <p className="text-body-lg text-on-surface-variant">
                {error ?? "Terjadi kesalahan pada pembayaran. Silakan coba lagi."}
              </p>
              <div className="flex flex-col sm:flex-row gap-3 justify-center pt-4">
                <Link
                  href="/onboarding"
                  className="bg-primary text-on-primary text-body-md font-semibold px-8 py-3.5 rounded-full hover:bg-primary-container transition-all shadow-card"
                >
                  Coba Lagi
                </Link>
                <Link
                  href="/"
                  className="border border-outline-variant text-on-surface text-body-md font-medium px-8 py-3.5 rounded-full hover:bg-surface-container transition-all"
                >
                  Pakai Paket Gratis
                </Link>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
