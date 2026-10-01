"use client";

import { useState, useTransition, useEffect } from "react";
import { useRouter } from "next/navigation";
import { formatRupiah } from "@/lib/utils";
import { AddressRegionFields, type AddressRegion } from "@/components/address-region-fields";
import type { ManualPaymentSettings } from "@/lib/manual-payment";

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
  initialCustomer?: { name: string; email: string; phone: string } | null;
  savedAddresses?: Array<{
    id: string;
    label: string;
    recipient: string;
    phone: string;
    address_line: string;
    province: string;
    city: string;
    district: string;
    village: string;
    postal_code: string;
    is_primary: boolean;
  }>;
  subtotalIdr: number;
  manualPayment: ManualPaymentSettings;
  action: (formData: FormData) => Promise<CheckoutResult>;
}

export default function CheckoutForm({ tenantId, shippingCostIdr, initialCustomer, savedAddresses = [], subtotalIdr, manualPayment, action }: Props) {
  const router = useRouter();
  const [error, setError] = useState<string | null>(null);
  const [isPending, startTransition] = useTransition();
  const [shippingRates, setShippingRates] = useState<ShippingRate[]>([]);
  const [selectedShipping, setSelectedShipping] = useState<ShippingRate | null>(null);
  const [region, setRegion] = useState<AddressRegion>({ province: "", city: "", district: "", village: "", postalCode: "" });
  const [loadingRates, setLoadingRates] = useState(false);
  const [totalWeightGram, setTotalWeightGram] = useState(0);
  const [customerName, setCustomerName] = useState(initialCustomer?.name ?? "");
  const [phone, setPhone] = useState(initialCustomer?.phone ?? "");
  const [address, setAddress] = useState("");
  const [selectedAddressId, setSelectedAddressId] = useState("");
  const [voucherCode, setVoucherCode] = useState("");
  const [voucherDiscount, setVoucherDiscount] = useState(0);
  const [voucherMessage, setVoucherMessage] = useState("");
  const [checkingVoucher, setCheckingVoucher] = useState(false);
  const [paymentMethod, setPaymentMethod] = useState<"manual_transfer" | "cod">("manual_transfer");

  // Fetch shipping rates when city selected
  useEffect(() => {
    if (region.postalCode.length !== 5) return;
    setLoadingRates(true);
    setSelectedShipping(null);
    fetch(`/api/shipping/rates?postal_code=${region.postalCode}`)
      .then((r) => r.json())
      .then((data) => {
        const rates = data.rates ?? [];
        setShippingRates(rates);
        setTotalWeightGram(Number(data.totalWeightGram) || 0);
        if (rates.length > 0) setSelectedShipping(rates[0]);
        setLoadingRates(false);
      })
      .catch(() => setLoadingRates(false));
  }, [region.postalCode]);

  const finalShippingCost = selectedShipping?.priceIdr ?? shippingCostIdr;
  const grandTotal = Math.max(0, subtotalIdr - voucherDiscount + finalShippingCost);

  function useSavedAddress(addressId: string) {
    setSelectedAddressId(addressId);
    if (!addressId) {
      setAddress("");
      setRegion({ province: "", city: "", district: "", village: "", postalCode: "" });
      return;
    }

    const selectedAddress = savedAddresses.find((entry) => entry.id === addressId);
    if (!selectedAddress) return;
    setCustomerName(selectedAddress.recipient);
    setPhone(selectedAddress.phone);
    setAddress(selectedAddress.address_line);
    setRegion({
      province: selectedAddress.province ?? "",
      city: selectedAddress.city,
      district: selectedAddress.district ?? "",
      village: selectedAddress.village ?? "",
      postalCode: selectedAddress.postal_code,
    });
  }

  async function applyVoucher() {
    const code = voucherCode.trim().toUpperCase();
    if (!code) return;
    setCheckingVoucher(true);
    setVoucherMessage("");
    try {
      const res = await fetch("/api/voucher/validate", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ tenant_id: tenantId, code, subtotal_idr: subtotalIdr }),
      });
      const data = await res.json();
      if (data.valid) {
        const discount = Number(data.discount_idr) || 0;
        setVoucherCode(code);
        setVoucherDiscount(discount);
        setVoucherMessage(`Voucher aktif: hemat ${formatRupiah(discount)}`);
      } else {
        setVoucherDiscount(0);
        setVoucherMessage("Kode voucher tidak valid atau belum memenuhi syarat.");
      }
    } finally {
      setCheckingVoucher(false);
    }
  }

  return (
    <form
      id="checkout-form"
      onSubmit={(e) => {
        e.preventDefault();
        const fd = new FormData(e.currentTarget);
        fd.set("shipping_courier", selectedShipping?.courierCode ?? "");
        fd.set("shipping_service", selectedShipping?.serviceCode ?? "");
        setError(null);
        startTransition(async () => {
          const r = await action(fd);
          if (!r.ok) {
            setError(r.error ?? "Gagal");
            return;
          }
          // Redirect to payment page when available; manual payment opens order detail.
          if (r.paymentRedirectUrl) {
            window.location.href = r.paymentRedirectUrl;
          } else if (r.orderId) {
            router.push(`/order/${r.orderId}`);
          }
        });
      }}
      className="space-y-6"
    >
      <input type="hidden" name="tenant_id" value={tenantId} />
      <input type="hidden" name="voucher_code" value={voucherDiscount > 0 ? voucherCode : ""} />

      {/* Customer info */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <div className="flex flex-col gap-2">
          <label htmlFor="customer_name" className="text-body-md font-semibold text-on-surface">Nama Lengkap</label>
          <input id="customer_name" name="customer_name" required maxLength={100} value={customerName} onChange={(event) => setCustomerName(event.target.value)} className="w-full px-4 py-3 rounded-xl border border-outline-variant bg-surface-container-lowest text-body-md text-on-surface placeholder:text-on-surface-variant/50 focus:outline-none focus:ring-2 focus:ring-primary focus:border-primary transition-all" placeholder="Nama lengkap" />
        </div>
        <div className="flex flex-col gap-2">
          <label htmlFor="customer_email" className="text-body-md font-semibold text-on-surface">Email</label>
          <input id="customer_email" name="customer_email" type="email" required defaultValue={initialCustomer?.email ?? ""} className="w-full px-4 py-3 rounded-xl border border-outline-variant bg-surface-container-lowest text-body-md text-on-surface placeholder:text-on-surface-variant/50 focus:outline-none focus:ring-2 focus:ring-primary focus:border-primary transition-all" placeholder="email@contoh.com" />
        </div>
      </div>

      <div className="flex flex-col gap-2">
        <label htmlFor="phone" className="text-body-md font-semibold text-on-surface">Nomor Telepon</label>
        <input id="phone" name="phone" type="tel" required value={phone} onChange={(event) => setPhone(event.target.value)} className="w-full px-4 py-3 rounded-xl border border-outline-variant bg-surface-container-lowest text-body-md text-on-surface placeholder:text-on-surface-variant/50 focus:outline-none focus:ring-2 focus:ring-primary focus:border-primary transition-all" placeholder="08xxxxxxxxxx" />
      </div>

      {savedAddresses.length > 0 && (
        <>
        <div className="flex flex-col gap-3">
          <div>
            <p className="text-body-md font-semibold text-on-surface">Pilih Alamat</p>
            <p className="mt-1 text-label-sm text-on-surface-variant">
              Gunakan alamat tersimpan atau isi alamat baru untuk checkout ini.
            </p>
          </div>

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <label
              className={`cursor-pointer rounded-2xl border p-4 transition-all ${
                selectedAddressId === ""
                  ? "border-primary bg-primary-container/5"
                  : "border-outline-variant/30 hover:border-primary/50"
              }`}
            >
              <input
                type="radio"
                name="saved_address_choice"
                value=""
                checked={selectedAddressId === ""}
                onChange={() => useSavedAddress("")}
                className="sr-only"
              />
              <span className="flex items-start gap-3">
                <span className="material-symbols-outlined text-primary text-[20px]">add_location_alt</span>
                <span>
                  <span className="block text-body-md font-semibold text-on-surface">Alamat baru</span>
                  <span className="mt-1 block text-label-sm text-on-surface-variant">Isi alamat pengiriman secara manual.</span>
                </span>
              </span>
            </label>

            {savedAddresses.map((entry) => (
              <label
                key={entry.id}
                className={`cursor-pointer rounded-2xl border p-4 transition-all ${
                  selectedAddressId === entry.id
                    ? "border-primary bg-primary-container/5"
                    : "border-outline-variant/30 hover:border-primary/50"
                }`}
              >
                <input
                  type="radio"
                  name="saved_address_choice"
                  value={entry.id}
                  checked={selectedAddressId === entry.id}
                  onChange={() => useSavedAddress(entry.id)}
                  className="sr-only"
                />
                <span className="flex items-start gap-3">
                  <span className="material-symbols-outlined text-primary text-[20px]">location_on</span>
                  <span className="min-w-0">
                    <span className="flex flex-wrap items-center gap-2">
                      <span className="text-body-md font-semibold text-on-surface">{entry.label || "Alamat"}</span>
                      {entry.is_primary && (
                        <span className="rounded-full bg-tertiary-container/20 px-2 py-0.5 text-[11px] font-semibold text-tertiary">
                          Utama
                        </span>
                      )}
                    </span>
                    <span className="mt-1 block text-label-sm text-on-surface-variant">
                      {entry.recipient} - {entry.phone}
                    </span>
                    <span className="mt-1 block text-label-sm text-on-surface-variant line-clamp-2">
                      {entry.address_line}, {entry.village}, {entry.district}, {entry.city}, {entry.postal_code}
                    </span>
                  </span>
                </span>
              </label>
            ))}
          </div>
        </div>
        <div className="hidden">
          <label htmlFor="saved_address" className="text-body-md font-semibold text-on-surface">Pilih Alamat Tersimpan</label>
          <select
            id="saved_address"
            className="w-full rounded-xl border border-outline-variant bg-surface-container-lowest px-4 py-3 text-body-md text-on-surface focus:border-primary focus:outline-none focus:ring-2 focus:ring-primary"
            defaultValue=""
            onChange={(event) => {
              const selectedAddress = savedAddresses.find((entry) => entry.id === event.target.value);
              if (!selectedAddress) return;
              setCustomerName(selectedAddress.recipient);
              setPhone(selectedAddress.phone);
              setAddress(selectedAddress.address_line);
              setRegion({
                province: selectedAddress.province ?? "",
                city: selectedAddress.city,
                district: selectedAddress.district ?? "",
                village: selectedAddress.village ?? "",
                postalCode: selectedAddress.postal_code,
              });
            }}
          >
            <option value="">Isi alamat baru</option>
            {savedAddresses.map((entry) => (
              <option key={entry.id} value={entry.id}>{entry.label || "Alamat"} — {entry.recipient}, {entry.city}</option>
            ))}
          </select>
        </div>
        </>
      )}

      <div className="flex flex-col gap-2">
        <label htmlFor="address" className="text-body-md font-semibold text-on-surface">Alamat Pengiriman</label>
        <textarea id="address" name="address" rows={3} required value={address} onChange={(event) => setAddress(event.target.value)} className="w-full px-4 py-3 rounded-xl border border-outline-variant bg-surface-container-lowest text-body-md text-on-surface placeholder:text-on-surface-variant/50 focus:outline-none focus:ring-2 focus:ring-primary focus:border-primary transition-all resize-none" placeholder="Jalan, RT/RW, Kelurahan, Kecamatan" />
      </div>

      <AddressRegionFields initial={region} onChange={setRegion} />

      {/* Shipping method selection */}
      <div>
        <h3 className="text-body-md font-semibold text-on-surface mb-3 flex items-center gap-2">
          <span className="material-symbols-outlined text-primary text-[20px]">local_shipping</span>
          Pilih Kurir
        </h3>
        {totalWeightGram > 0 && (
          <p className="mb-3 text-label-sm text-on-surface-variant">
            Berat kiriman: {(totalWeightGram / 1000).toLocaleString("id-ID", { maximumFractionDigits: 3 })} kg
          </p>
        )}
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
                    {region.postalCode.length !== 5 ? "Lengkapi kode pos untuk melihat opsi kurir" : loadingRates ? "Memuat tarif..." : "Tidak ada tarif tersedia"}
                  </p>
                </div>
                <span className="ml-auto text-body-md font-semibold text-on-surface">{formatRupiah(shippingCostIdr)}</span>
              </div>
            </div>
          )}
        </div>
      </div>

      <div>
        <h3 className="text-body-md font-semibold text-on-surface mb-3 flex items-center gap-2">
          <span className="material-symbols-outlined text-primary text-[20px]">sell</span>
          Voucher
        </h3>
        <div className="flex flex-col gap-2 sm:flex-row">
          <input
            value={voucherCode}
            onChange={(event) => setVoucherCode(event.target.value.toUpperCase())}
            placeholder="Masukkan kode voucher"
            className="min-w-0 flex-1 rounded-xl border border-outline-variant bg-surface-container-lowest px-4 py-3 font-mono text-body-md uppercase text-on-surface focus:border-primary focus:outline-none focus:ring-2 focus:ring-primary"
          />
          <button
            type="button"
            onClick={applyVoucher}
            disabled={checkingVoucher || !voucherCode.trim()}
            className="rounded-xl border border-primary px-5 py-3 text-body-md font-semibold text-primary disabled:opacity-50"
          >
            {checkingVoucher ? "Memeriksa..." : "Gunakan"}
          </button>
        </div>
        {voucherMessage && (
          <p className={`mt-2 text-body-sm ${voucherDiscount > 0 ? "text-tertiary" : "text-error"}`}>
            {voucherMessage}
          </p>
        )}
      </div>

      {/* Payment method info */}
      <div>
        <h3 className="text-body-md font-semibold text-on-surface mb-3 flex items-center gap-2">
          <span className="material-symbols-outlined text-primary text-[20px]">payment</span>
          Metode Pembayaran
        </h3>
        <div className="p-4 rounded-xl border border-outline-variant/30 bg-surface-container-low">
          <div className="space-y-3">
            <label className={`flex cursor-pointer items-start gap-3 rounded-xl border p-4 ${paymentMethod === "manual_transfer" ? "border-primary bg-primary-container/5" : "border-outline-variant/30"}`}>
              <input
                type="radio"
                name="payment_method"
                value="manual_transfer"
                checked={paymentMethod === "manual_transfer"}
                onChange={() => setPaymentMethod("manual_transfer")}
                className="mt-1 h-4 w-4 text-primary"
              />
              <span>
                <span className="block text-body-md font-semibold text-on-surface">Bayar Online (QRIS, VA, E-Wallet)</span>
                <span className="mt-1 block text-label-sm text-on-surface-variant">
                  Bayar otomatis via QRIS, Virtual Account, atau dompet digital. Konfirmasi instan.
                </span>
              </span>
            </label>
            {manualPayment.codEnabled && (
              <label className={`flex cursor-pointer items-start gap-3 rounded-xl border p-4 ${paymentMethod === "cod" ? "border-primary bg-primary-container/5" : "border-outline-variant/30"}`}>
                <input
                  type="radio"
                  name="payment_method"
                  value="cod"
                  checked={paymentMethod === "cod"}
                  onChange={() => setPaymentMethod("cod")}
                  className="mt-1 h-4 w-4 text-primary"
                />
                <span>
                  <span className="block text-body-md font-semibold text-on-surface">COD / Bayar di Tempat</span>
                  <span className="mt-1 block text-label-sm text-on-surface-variant">
                    Bayar tunai saat pesanan diterima. Tidak perlu bayar di awal.
                  </span>
                </span>
              </label>
            )}
          </div>
          {paymentMethod === "manual_transfer" && (
            <p className="mt-3 text-label-sm text-on-surface-variant px-1">
              Setelah klik &quot;Buat Pesanan&quot;, Anda akan diarahkan ke halaman pembayaran untuk menyelesaikan transaksi.
            </p>
          )}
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
        className="hidden w-full bg-primary hover:bg-primary-container text-on-primary text-body-lg font-semibold py-4 rounded-full transition-all duration-300 shadow-btn-primary hover:shadow-btn-primary-hover hover:-translate-y-0.5 active:translate-y-0 lg:flex items-center justify-center gap-3 disabled:opacity-50 disabled:cursor-not-allowed disabled:hover:translate-y-0"
      >
        {isPending ? (
          <>
            <span className="material-symbols-outlined animate-spin text-[20px]">progress_activity</span>
            Memproses...
          </>
        ) : (
          <>
            <span className="material-symbols-outlined text-[20px]">lock</span>
            Buat Pesanan — {formatRupiah(grandTotal)}
          </>
        )}
      </button>

      <p className="text-label-sm font-label text-on-surface-variant text-center">
        Dengan melanjutkan, Anda menyetujui Syarat & Ketentuan kami.
      </p>
    </form>
  );
}
