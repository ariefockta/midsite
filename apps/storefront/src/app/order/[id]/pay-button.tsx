"use client";

import { useState, useTransition } from "react";
import { reinitiatePaymentAction } from "./actions";

interface Props {
  orderId: string;
  paymentToken: string | null;
  paymentUrl: string | null;
  midtransClientKey: string;
  isSandbox: boolean;
}

export function PayButton({ orderId, paymentToken, paymentUrl }: Props) {
  const [isPending, startTransition] = useTransition();
  const [error, setError] = useState<string | null>(null);

  function handlePay() {
    setError(null);

    // If we already have a Midtrans redirect URL, go there directly
    if (paymentUrl && paymentUrl.startsWith("http")) {
      window.location.href = paymentUrl;
      return;
    }

    // Token is null — need to re-initiate payment from server
    startTransition(async () => {
      const result = await reinitiatePaymentAction(orderId);
      if (!result.ok) {
        setError(result.error ?? "Gagal membuat pembayaran");
        return;
      }

      // Redirect to Midtrans payment page or stub
      if (result.redirectUrl) {
        window.location.href = result.redirectUrl;
      }
    });
  }

  return (
    <>
      <button
        onClick={handlePay}
        disabled={isPending}
        className="inline-flex items-center gap-2 bg-secondary text-on-secondary text-body-md font-semibold py-3 px-6 rounded-full hover:brightness-95 transition-all shadow-sm disabled:opacity-50"
      >
        <span className="material-symbols-outlined text-[18px]">payment</span>
        {isPending ? "Memproses..." : "Bayar Sekarang"}
      </button>

      {error && (
        <p className="mt-2 text-body-sm text-error">{error}</p>
      )}
    </>
  );
}
