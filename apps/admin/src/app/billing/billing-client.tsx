"use client";

import { useState, useTransition } from "react";
import { upgradePlanAction } from "./actions";
import { formatRupiah } from "@/lib/utils";

interface Plan {
  code: string;
  name: string;
  price: number;
  maxProducts: number;
  maxStaff: number;
  features?: string[];
}

interface Props {
  tenantId: string;
  currentPlanCode: string;
  plans: Plan[];
}

export function BillingClient({ tenantId, currentPlanCode, plans }: Props) {
  const [isPending, startTransition] = useTransition();
  const [message, setMessage] = useState<{ type: "success" | "error"; text: string } | null>(null);
  const [showDowngradeConfirm, setShowDowngradeConfirm] = useState<string | null>(null);

  const currentPlanPrice = plans.find((p) => p.code === currentPlanCode)?.price ?? 0;

  function handlePlanChange(planCode: string) {
    const targetPlan = plans.find((p) => p.code === planCode);
    if (!targetPlan) return;

    // If downgrade, show confirmation
    if (targetPlan.price < currentPlanPrice) {
      setShowDowngradeConfirm(planCode);
      return;
    }

    executePlanChange(planCode);
  }

  function executePlanChange(planCode: string) {
    setShowDowngradeConfirm(null);
    setMessage(null);
    startTransition(async () => {
      const fd = new FormData();
      fd.set("tenant_id", tenantId);
      fd.set("plan_code", planCode);
      const result = await upgradePlanAction(fd);
      if (result.ok) {
        if (result.paymentUrl) {
          // Redirect to Midtrans payment page
          window.location.href = result.paymentUrl;
        } else {
          setMessage({ type: "success", text: `Berhasil beralih ke paket ${result.newPlan?.toUpperCase()}` });
        }
      } else {
        setMessage({ type: "error", text: result.error ?? "Gagal mengubah paket" });
      }
    });
  }

  return (
    <div>
      <h2 className="text-title-lg text-on-surface mb-4">Pilih Paket</h2>

      {message && (
        <div
          className={`mb-4 px-4 py-3 rounded-xl border ${
            message.type === "success"
              ? "bg-tertiary-container/10 border-tertiary/20 text-tertiary"
              : "bg-error-container/10 border-error/20 text-error"
          }`}
        >
          <p className="text-body-md font-medium">{message.text}</p>
        </div>
      )}

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
        {plans.map((p) => {
          const isCurrent = p.code === currentPlanCode;
          const isUpgrade = p.price > currentPlanPrice;
          const isDowngrade = p.price < currentPlanPrice;

          return (
            <div
              key={p.code}
              className={`rounded-2xl p-5 border flex flex-col ${
                isCurrent
                  ? "border-primary bg-primary-container/5 shadow-card"
                  : "border-outline-variant/30 bg-surface-container-lowest shadow-card hover:shadow-card-hover transition-all"
              }`}
            >
              <h3 className="text-title-lg text-on-surface font-bold">{p.name}</h3>
              <p className="text-headline-md text-primary font-bold mt-2">
                {p.price === 0 ? "Gratis" : `${formatRupiah(p.price)}/bln`}
              </p>
              <div className="mt-3 space-y-1.5 text-body-sm text-on-surface-variant">
                {p.features && p.features.length > 0 ? (
                  p.features.map((f) => (
                    <p key={f} className="flex items-center gap-1.5">
                      <span className="material-symbols-outlined text-[14px] text-primary">check_circle</span>
                      {f}
                    </p>
                  ))
                ) : (
                  <>
                    <p>• {p.maxProducts === -1 ? "Unlimited" : p.maxProducts} produk</p>
                    <p>• {p.maxStaff === -1 ? "Unlimited" : p.maxStaff} staff</p>
                  </>
                )}
              </div>
              <div className="flex-1" />
              {isCurrent ? (
                <span className="mt-4 w-full py-2.5 rounded-full text-body-md font-medium text-center border border-primary text-primary">
                  Paket Saat Ini
                </span>
              ) : (
                <button
                  onClick={() => handlePlanChange(p.code)}
                  disabled={isPending}
                  className={`mt-4 w-full py-2.5 rounded-full text-body-md font-semibold text-center transition-all disabled:opacity-50 ${
                    isUpgrade
                      ? "bg-primary text-on-primary hover:bg-primary-container"
                      : "border border-outline-variant text-on-surface-variant hover:bg-surface-container"
                  }`}
                >
                  {isPending ? "..." : isUpgrade ? "Upgrade" : "Downgrade"}
                </button>
              )}
            </div>
          );
        })}
      </div>

      {/* Downgrade confirmation dialog */}
      {showDowngradeConfirm && (
        <div className="fixed inset-0 bg-scrim/50 z-50 flex items-center justify-center p-4">
          <div className="bg-surface-container-lowest rounded-2xl border border-outline-variant/20 shadow-card p-6 max-w-md w-full space-y-4">
            <div className="flex items-center gap-3">
              <span className="material-symbols-outlined text-error text-[28px]">warning</span>
              <h3 className="text-title-lg text-on-surface font-bold">Konfirmasi Downgrade</h3>
            </div>
            <p className="text-body-md text-on-surface-variant">
              Downgrade paket dapat membatasi fitur dan kuota yang tersedia. 
              Produk atau staff melebihi limit baru tidak akan dihapus, tetapi Anda tidak bisa menambahkan yang baru.
            </p>
            <div className="flex gap-3 pt-2">
              <button
                onClick={() => setShowDowngradeConfirm(null)}
                className="flex-1 border border-outline-variant text-on-surface text-body-md font-medium py-2.5 rounded-full hover:bg-surface-container transition-all"
              >
                Batal
              </button>
              <button
                onClick={() => executePlanChange(showDowngradeConfirm)}
                disabled={isPending}
                className="flex-1 bg-error text-on-error text-body-md font-semibold py-2.5 rounded-full hover:bg-error/80 transition-all disabled:opacity-50"
              >
                {isPending ? "Memproses..." : "Ya, Downgrade"}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
