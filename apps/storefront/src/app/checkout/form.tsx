"use client";

import { useState, useTransition, useEffect } from "react";
import { useRouter } from "next/navigation";
import { formatRupiah } from "@/lib/utils";
import { INDONESIA_CITIES, type CityData } from "@/lib/indonesia-cities";

interface CheckoutResult {
  ok: boolean;
  orderId?: string;
  paymentToken?: string | null;
  paymentRedirectUrl?: string | null;
  error?: string;
}

interface ShippingRate {
  courierCode: string;
  courierName: string;
  serviceCode: string;
  serviceName: string;
  durationDays: string;
  priceIdr: number;
}

interface Props {
  tenantId: string;
  shippingCostIdr: number;
  midtransClientKey: string;
  isSandbox: boolean;
  action: (formData: FormData) => Promise<CheckoutResult>;
}

export default function CheckoutForm({ tenantId, shippingCostIdr, action }: Props) {
  const router = useRouter();
  const [error, setError] = useState<string | null>(null);
  const [isPending, startTransition] = useTransition();
  const [shippingRates, setShippingRates] = useState<ShippingRate[]>([]);
  const [selectedShipping, setSelectedShipping] = useState<ShippingRate | null>(null);
  const [selectedCity, setSelectedCity] = useState<CityData | null>(null);
  const [loadingRates, setLoadingRates] = useState(false);

  // Fetch shipping rates when city selected
  useEffect(() => {
    if (!selectedCity) return;
    setLoadingRates(true);
    fetch(`/api/shipping/rates?postal_code=${selectedCity.postalCode}&weight=1000`)
      .then((r) => r.json())
      .then((data) => {
        const rates = data.rates ?? [];
        setShippingRates(rates);
        if (rates.length > 0) setSelectedShipping(rates[0]);
        setLoadingRates(false);
      })
      .catch(() => setLoadingRates(false));
  }, [selectedCity]);

  const finalShippingCost = selectedShipping?.priceIdr ?? shippingCostIdr;

  return (
    <form
      onSubmit={(e) => {
        e.preventDefault();
        const fd = new FormData(e.currentTarget);
        fd.set("shipping_cost_idr", String(finalShippingCost));
        setError(null);
        startTransition(async () => {
          const r = await action(fd);
          if (!r.ok) {
            setError(r.error ?? "Gagal");
            return;
          }
          // Redirect to Midtrans payment page or stub/success
          if (r.paymentRedirectUrl) {
            window.location.href = r.paymentRedirectUrl;
          } else if (r.orderId) {
            router.push(`/payment/success?order_id=${r.orderId}`);
          }
        });
      }}
      className="space-y-6"
    >
      <input type="hidden" name="tenant_id" value={tenantId} />
      <input type="hidden" name="shipping_cost_idr" value={finalShippingCost} />

      {/* Customer info */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <div className="flex flex-col gap-2">
          <label htmlFor="customer_name" className="text-body-md font-semibold text-on-surface">Nama Lengkap</label>
          <input id="customer_name" name="customer_name" required maxLength={100} className="w-full px-4 py-3 rounded-xl border border-outline-variant bg-surface-container-lowest text-body-md text-on-surface placeholder:text-on-surface-variant/50 focus:outline-none focus:ring-2 focus:ring-primary focus:border-primary transition-all" placeholder="Nama lengkap" />
        </div>
        <div className="flex flex-col gap-2">
          <label htmlFor="customer_email" className="text-body-md font-semibold text-on-surface">Email</label>
          <input id="customer_email" name="customer_email" type="email" required className="w-full px-4 py-3 rounded-xl border border-outline-variant bg-surface-container-lowest text-body-md text-on-surface placeholder:text-on-surface-variant/50 focus:outline-none focus:ring-2 focus:ring-primary focus:border-primary transition-all" placeholder="email@contoh.com" />
        </div>
      </div>

      <div className="flex flex-col gap-2">
        <label htmlFor="phone" className="text-body-md font-semibold text-on-surface">Nomor Telepon</label>
        <input id="phone" name="phone" type="tel" className="w-full px-4 py-3 rounded-xl border border-outline-variant bg-surface-container-lowest text-body-md text-on-surface placeholder:text-on-surface-variant/50 focus:outline-none focus:ring-2 focus:ring-primary focus:border-primary transition-all" placeholder="08xxxxxxxxxx" />
      </div>

      <div className="flex flex-col gap-2">
        <label htmlFor="address" className="text-body-md font-semibold text-on-surface">Alamat Pengiriman</label>
        <textarea id="address" name="address" rows={3} className="w-full px-4 py-3 rounded-xl border border-outline-variant bg-surface-container-lowest text-body-md text-on-surface placeholder:text-on-surface-variant/50 focus:outline-none focus:ring-2 focus:ring-primary focus:border-primary transition-all resize-none" placeholder="Jalan, RT/RW, Kelurahan, Kecamatan" />
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <div className="flex flex-col gap-2">
          <label htmlFor="city" className="text-body-md font-semibold text-on-surface">Kota</label>
          <select
            id="city"
            name="city"
            required
            className="w-full px-4 py-3 rounded-xl border border-outline-variant bg-surface-container-lowest text-body-md text-on-surface focus:outline-none focus:ring-2 focus:ring-primary focus:border-primary transition-all"
            value={selectedCity?.city ?? ""}
            onChange={(e) => {
              const city = INDONESIA_CITIES.find((c) => c.city === e.target.value);
              setSelectedCity(city ?? null);
            }}
          >
            <option value="">Pilih kota...</option>
            {INDONESIA_CITIES.map((c) => (
              <option key={c.city} value={c.city}>{c.city} — {c.province}</option>
            ))}
          </select>
        </div>
        <div className="flex flex-col gap-2">
          <label htmlFor="postal_code" className="text-body-md font-semibold text-on-surface">Kode Pos</label>
          <input
            id="postal_code"
            name="postal_code"
            readOnly
            value={selectedCity?.postalCode ?? ""}
            className="w-full px-4 py-3 rounded-xl border border-outline-variant bg-surface-container-low text-body-md text-on-surface-variant cursor-not-allowed"
            placeholder="Otomatis dari kota"
          />
        </div>
      </div>

      {/* Shipping method selection */}
      <div>
        <h3 className="text-body-md font-semibold text-on-surface mb-3 flex items-center gap-2">
          <span className="material-symbols-outlined text-primary text-[20px]">local_shipping</span>
          Pilih Kurir
        </h3>
        <div className="space-y-2">
          {shippingRates.length > 0 ? (
            shippingRates.map((rate) => (
              <label
                key={`${rate.courierCode}-${rate.serviceCode}`}
                className={`flex items-center justify-between p-4 rounded-xl border cursor-pointer transition-all ${
                  selectedShipping?.courierCode === rate.courierCode && selectedShipping?.serviceCode === rate.serviceCode
                    ? "border-primary bg-primary-container/5"
                    : "border-outline-variant/30 hover:border-primary/50"
                }`}
              >
                <div className="flex items-center gap-3">
                  <input
                    type="radio"
                    name="shipping_method"
                    value={`${rate.courierCode}-${rate.serviceCode}`}
                    checked={selectedShipping?.courierCode === rate.courierCode && selectedShipping?.serviceCode === rate.serviceCode}
                    onChange={() => setSelectedShipping(rate)}
                    className="w-4 h-4 text-primary"
                  />
                  <div>
                    <p className="text-body-md font-semibold text-on-surface">{rate.courierName}</p>
                    <p className="text-label-sm font-label text-on-surface-variant">{rate.serviceName} · {rate.durationDays} hari</p>
                  </div>
                </div>
                <span className="text-body-md font-semibold text-on-surface">{formatRupiah(rate.priceIdr)}</span>
              </label>
            ))
          ) : (
            <div className="p-4 rounded-xl border border-outline-variant/30 bg-surface-container-low">
              <div className="flex items-center gap-3">
                <span className="material-symbols-outlined text-primary">local_shipping</span>
                <div>
                  <p className="text-body-md font-semibold text-on-surface">Pengiriman Reguler</p>
                  <p className="text-label-sm font-label text-on-surface-variant">
                    {!selectedCity ? "Pilih kota untuk melihat opsi kurir" : loadingRates ? "Memuat tarif..." : "Tidak ada tarif tersedia"}
                  </p>
                </div>
                <span className="ml-auto text-body-md font-semibold text-on-surface">{formatRupiah(shippingCostIdr)}</span>
              </div>
            </div>
          )}
        </div>
      </div>

      {/* Payment method info */}
      <div>
        <h3 className="text-body-md font-semibold text-on-surface mb-3 flex items-center gap-2">
          <span className="material-symbols-outlined text-primary text-[20px]">payment</span>
          Metode Pembayaran
        </h3>
        <div className="p-4 rounded-xl border border-outline-variant/30 bg-surface-container-low">
          <p className="text-body-md text-on-surface font-medium mb-2">Midtrans — Multi Channel</p>
          <div className="flex flex-wrap gap-2">
            <span className="px-3 py-1 rounded-full bg-surface-container-lowest border border-outline-variant/30 text-label-sm font-label text-on-surface-variant">Bank Transfer (VA)</span>
            <span className="px-3 py-1 rounded-full bg-surface-container-lowest border border-outline-variant/30 text-label-sm font-label text-on-surface-variant">GoPay</span>
            <span className="px-3 py-1 rounded-full bg-surface-container-lowest border border-outline-variant/30 text-label-sm font-label text-on-surface-variant">OVO</span>
            <span className="px-3 py-1 rounded-full bg-surface-container-lowest border border-outline-variant/30 text-label-sm font-label text-on-surface-variant">DANA</span>
            <span className="px-3 py-1 rounded-full bg-surface-container-lowest border border-outline-variant/30 text-label-sm font-label text-on-surface-variant">ShopeePay</span>
            <span className="px-3 py-1 rounded-full bg-surface-container-lowest border border-outline-variant/30 text-label-sm font-label text-on-surface-variant">QRIS</span>
            <span className="px-3 py-1 rounded-full bg-surface-container-lowest border border-outline-variant/30 text-label-sm font-label text-on-surface-variant">Kartu Kredit</span>
          </div>
          <p className="text-label-sm font-label text-on-surface-variant mt-2">
            Popup pembayaran Midtrans akan muncul setelah klik Bayar. Pilih metode pembayaran dan selesaikan.
          </p>
        </div>
      </div>

      {error && (
        <div className="rounded-xl border border-error/30 bg-error-container/20 p-4 flex items-start gap-3">
          <span className="material-symbols-outlined text-error text-[20px] mt-0.5">error</span>
          <p className="text-body-md text-on-error-container">{error}</p>
        </div>
      )}

      <button
        type="submit"
        disabled={isPending}
        className="w-full bg-primary hover:bg-primary-container text-on-primary text-body-lg font-semibold py-4 rounded-full transition-all duration-300 shadow-btn-primary hover:shadow-btn-primary-hover hover:-translate-y-0.5 active:translate-y-0 flex items-center justify-center gap-3 disabled:opacity-50 disabled:cursor-not-allowed disabled:hover:translate-y-0"
      >
        {isPending ? (
          <>
            <span className="material-symbols-outlined animate-spin text-[20px]">progress_activity</span>
            Memproses...
          </>
        ) : (
          <>
            <span className="material-symbols-outlined text-[20px]">lock</span>
            Bayar Sekarang — {formatRupiah(finalShippingCost)} ongkir
          </>
        )}
      </button>

      <p className="text-label-sm font-label text-on-surface-variant text-center">
        Dengan melanjutkan, Anda menyetujui Syarat & Ketentuan kami.
      </p>
    </form>
  );
}
