"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";

interface Props {
  orderId: string;
}

/**
 * Client-side poller that refreshes the page every 5s
 * when order status is still pending_payment.
 * After Midtrans processes the payment (usually within 5-15s on sandbox),
 * the server-side syncPaymentStatus will catch it and the page re-renders
 * with the updated status.
 */
export function PaymentStatusPoller({ orderId }: Props) {
  const router = useRouter();
  const [count, setCount] = useState(0);
  const maxPolls = 12; // Max 60 seconds of polling (12 * 5s)

  useEffect(() => {
    if (count >= maxPolls) return;

    const timer = setTimeout(() => {
      setCount((c) => c + 1);
      router.refresh(); // Re-runs server component which calls syncPaymentStatus
    }, 5000);

    return () => clearTimeout(timer);
  }, [count, router]);

  if (count >= maxPolls) {
    return (
      <div className="mb-4 p-3 rounded-xl bg-secondary-container/20 border border-secondary/20">
        <p className="text-body-sm text-secondary">
          Status pembayaran belum diperbarui otomatis. Silakan refresh halaman ini secara manual atau cek di halaman{" "}
          <a href={`/order/${orderId}`} className="underline font-medium">Detail Pesanan</a>.
        </p>
      </div>
    );
  }

  return (
    <div className="mb-4 p-3 rounded-xl bg-primary-container/20 border border-primary/20 flex items-center justify-center gap-2">
      <div className="w-4 h-4 border-2 border-primary border-t-transparent rounded-full animate-spin" />
      <p className="text-body-sm text-primary">
        Memeriksa status pembayaran... ({count + 1}/{maxPolls})
      </p>
    </div>
  );
}
