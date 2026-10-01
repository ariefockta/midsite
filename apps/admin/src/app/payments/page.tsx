import { redirect } from "next/navigation";
import { getCurrentTenantContext, hasMinRole } from "@/lib/rbac";
import { serviceHeaders } from "@/lib/postgrest-service";
import {
  addManualPaymentMethodAction,
  deleteManualPaymentMethodAction,
  updateManualPaymentMethodAction,
  updateManualPaymentAction,
} from "../settings/payment-actions";

const POSTGREST_URL = process.env.POSTGREST_URL ?? "http://localhost:5430";

interface ManualPaymentData {
  bankName: string;
  accountNumber: string;
  accountHolder: string;
  qrisLabel: string;
  instructions: string;
  codEnabled: boolean;
  paymentMethods: PaymentMethod[];
}

interface PaymentMethod {
  id: string;
  type: "bank" | "qris";
  label: string;
  bankName: string;
  accountNumber: string;
  accountHolder: string;
  qrisLabel: string;
  enabled: boolean;
}

async function getManualPaymentData(tenantId: string): Promise<ManualPaymentData> {
  const res = await fetch(
    `${POSTGREST_URL}/theme_settings?tenant_id=eq.${encodeURIComponent(tenantId)}&select=content_json&limit=1`,
    { headers: serviceHeaders(), cache: "no-store" },
  );
  const rows = res.ok ? await res.json() : [];
  const manualPayment = rows[0]?.content_json?.manualPayment ?? {};
  const rawMethods = Array.isArray(manualPayment.paymentMethods) ? manualPayment.paymentMethods : [];
  const paymentMethods: PaymentMethod[] = rawMethods
    .map((entry: Record<string, unknown>) => ({
      id: String(entry.id ?? ""),
      type: entry.type === "qris" ? "qris" : "bank",
      label: String(entry.label ?? ""),
      bankName: String(entry.bankName ?? ""),
      accountNumber: String(entry.accountNumber ?? ""),
      accountHolder: String(entry.accountHolder ?? ""),
      qrisLabel: String(entry.qrisLabel ?? ""),
      enabled: entry.enabled !== false,
    }))
    .filter((entry: PaymentMethod) => entry.id);

  if (
    paymentMethods.length === 0 &&
    (manualPayment.bankName || manualPayment.accountNumber || manualPayment.accountHolder || manualPayment.qrisLabel)
  ) {
    if (manualPayment.bankName || manualPayment.accountNumber || manualPayment.accountHolder) {
      paymentMethods.push({
        id: "legacy-bank",
        type: "bank",
        label: "Transfer Bank",
        bankName: String(manualPayment.bankName ?? ""),
        accountNumber: String(manualPayment.accountNumber ?? ""),
        accountHolder: String(manualPayment.accountHolder ?? ""),
        qrisLabel: "",
        enabled: true,
      });
    }
    if (manualPayment.qrisLabel) {
      paymentMethods.push({
        id: "legacy-qris",
        type: "qris",
        label: "QRIS",
        bankName: "",
        accountNumber: "",
        accountHolder: "",
        qrisLabel: String(manualPayment.qrisLabel ?? ""),
        enabled: true,
      });
    }
  }

  return {
    bankName: manualPayment.bankName ?? "",
    accountNumber: manualPayment.accountNumber ?? "",
    accountHolder: manualPayment.accountHolder ?? "",
    qrisLabel: manualPayment.qrisLabel ?? "",
    instructions:
      manualPayment.instructions ??
      "Silakan transfer sesuai nominal order. Pesanan diproses setelah admin toko memverifikasi pembayaran.",
    codEnabled: manualPayment.codEnabled !== false,
    paymentMethods,
  };
}

export default async function PaymentsPage() {
  const ctx = await getCurrentTenantContext();
  if (!ctx.tenant || !hasMinRole(ctx.role, "admin")) {
    redirect("/");
  }

  const manualPayment = await getManualPaymentData(ctx.tenant.id);

  return (
    <div className="flex flex-col gap-6">
      <div>
        <h1 className="text-headline-md text-on-surface">Pembayaran</h1>
        <p className="mt-1 text-body-md text-on-surface-variant">
          Atur metode pembayaran yang dilihat customer saat checkout.
        </p>
      </div>

      <div className="rounded-2xl border border-outline-variant/20 bg-surface-container-lowest p-6 shadow-card">
        <h2 className="mb-2 flex items-center gap-2 text-title-lg text-on-surface">
          <span className="material-symbols-outlined text-primary">payments</span>
          Metode Pembayaran Customer
        </h2>
        <p className="mb-5 text-body-sm text-on-surface-variant">
          Tambahkan rekening bank atau QRIS yang akan tampil di checkout customer.
        </p>

        {manualPayment.paymentMethods.length > 0 ? (
          <div className="mb-6 grid grid-cols-1 gap-3 md:grid-cols-2">
            {manualPayment.paymentMethods.map((method) => (
              <div key={method.id} className="rounded-2xl border border-outline-variant/20 bg-surface-container-low p-4">
                {method.id.startsWith("legacy-") ? (
                  <div className="flex items-start justify-between gap-3">
                    <div className="flex items-start gap-3">
                      <span className="material-symbols-outlined text-primary">
                        {method.type === "qris" ? "qr_code_2" : "account_balance"}
                      </span>
                      <div>
                        <p className="text-body-md font-semibold text-on-surface">{method.label || (method.type === "qris" ? "QRIS" : "Transfer Bank")}</p>
                        {method.type === "qris" ? (
                          <p className="mt-1 text-body-sm text-on-surface-variant">{method.qrisLabel}</p>
                        ) : (
                          <>
                            <p className="mt-1 text-body-sm text-on-surface-variant">{method.bankName} {method.accountNumber}</p>
                            <p className="text-body-sm text-on-surface-variant">a.n. {method.accountHolder}</p>
                          </>
                        )}
                        <p className="mt-2 text-label-sm text-on-surface-variant">
                          Data lama. Tambahkan ulang sebagai metode baru agar bisa diedit/hapus.
                        </p>
                      </div>
                    </div>
                  </div>
                ) : (
                  <div className="space-y-4">
                    <form action={updateManualPaymentMethodAction} className="grid grid-cols-1 gap-3">
                      <input type="hidden" name="method_id" value={method.id} />
                      <div className="flex items-center gap-2">
                        <span className="material-symbols-outlined text-primary">
                          {method.type === "qris" ? "qr_code_2" : "account_balance"}
                        </span>
                        <p className="text-body-md font-semibold text-on-surface">Edit metode</p>
                      </div>
                      <select name="method_type" defaultValue={method.type} className="rounded-xl border border-outline-variant bg-surface-container-lowest px-4 py-3">
                        <option value="bank">Transfer Bank</option>
                        <option value="qris">QRIS</option>
                      </select>
                      <input name="label" defaultValue={method.label} placeholder="Label, contoh: BCA Utama / QRIS Toko" className="rounded-xl border border-outline-variant bg-surface-container-lowest px-4 py-3" />
                      <input name="bank_name" defaultValue={method.bankName} placeholder="Nama bank" className="rounded-xl border border-outline-variant bg-surface-container-lowest px-4 py-3" />
                      <input name="account_number" defaultValue={method.accountNumber} placeholder="Nomor rekening" className="rounded-xl border border-outline-variant bg-surface-container-lowest px-4 py-3" />
                      <input name="account_holder" defaultValue={method.accountHolder} placeholder="Nama pemilik rekening" className="rounded-xl border border-outline-variant bg-surface-container-lowest px-4 py-3" />
                      <input name="qris_label" defaultValue={method.qrisLabel} placeholder="Label / instruksi QRIS" className="rounded-xl border border-outline-variant bg-surface-container-lowest px-4 py-3" />
                      <button className="rounded-full bg-primary px-5 py-2.5 text-body-md font-semibold text-on-primary">
                        Simpan Perubahan
                      </button>
                    </form>
                    <form action={deleteManualPaymentMethodAction}>
                      <input type="hidden" name="method_id" value={method.id} />
                      <button className="w-full rounded-full border border-error/40 px-5 py-2.5 text-body-md font-semibold text-error hover:bg-error-container/20">
                        Hapus Metode
                      </button>
                    </form>
                  </div>
                )}
              </div>
            ))}
          </div>
        ) : (
          <div className="mb-6 rounded-2xl border border-dashed border-outline-variant/40 bg-surface-container-low p-5 text-center">
            <p className="text-body-md font-semibold text-on-surface">Belum ada metode pembayaran.</p>
            <p className="mt-1 text-body-sm text-on-surface-variant">Tambahkan rekening bank atau QRIS pertama Anda.</p>
          </div>
        )}

        <form action={addManualPaymentMethodAction} className="grid grid-cols-1 gap-4 rounded-2xl border border-outline-variant/20 p-4 md:grid-cols-2">
          <div className="md:col-span-2">
            <h3 className="text-title-sm font-semibold text-on-surface">Tambah metode pembayaran</h3>
            <p className="mt-1 text-body-sm text-on-surface-variant">Isi data bank atau QRIS. Field yang tidak relevan boleh dikosongkan.</p>
          </div>
          <select name="method_type" defaultValue="bank" className="rounded-xl border border-outline-variant px-4 py-3">
            <option value="bank">Transfer Bank</option>
            <option value="qris">QRIS</option>
          </select>
          <input name="label" placeholder="Label, contoh: BCA Utama / QRIS Toko" className="rounded-xl border border-outline-variant px-4 py-3" />
          <input name="bank_name" placeholder="Nama bank, contoh: BCA" className="rounded-xl border border-outline-variant px-4 py-3" />
          <input name="account_number" placeholder="Nomor rekening" className="rounded-xl border border-outline-variant px-4 py-3" />
          <input name="account_holder" placeholder="Nama pemilik rekening" className="rounded-xl border border-outline-variant px-4 py-3" />
          <input name="qris_label" placeholder="Label / instruksi QRIS" className="rounded-xl border border-outline-variant px-4 py-3" />
          <div className="md:col-span-2">
            <button className="rounded-full bg-primary px-5 py-2.5 text-body-md font-semibold text-on-primary">
              Tambah Metode
            </button>
          </div>
        </form>
      </div>

      <div className="rounded-2xl border border-outline-variant/20 bg-surface-container-lowest p-6 shadow-card">
        <h2 className="mb-2 flex items-center gap-2 text-title-lg text-on-surface">
          <span className="material-symbols-outlined text-primary">tune</span>
          Pengaturan Checkout
        </h2>
        <p className="mb-5 text-body-sm text-on-surface-variant">
          Atur instruksi pembayaran dan opsi COD.
        </p>
        <form action={updateManualPaymentAction} className="grid grid-cols-1 gap-4">
          <textarea name="instructions" defaultValue={manualPayment.instructions} rows={4} placeholder="Instruksi pembayaran untuk customer" className="rounded-xl border border-outline-variant px-4 py-3" />
          <label className="flex items-center gap-3 rounded-xl border border-outline-variant/30 bg-surface-container-low px-4 py-3 md:col-span-2">
            <input name="cod_enabled" type="checkbox" defaultChecked={manualPayment.codEnabled} className="h-4 w-4 text-primary" />
            <span className="text-body-md text-on-surface">Aktifkan opsi COD / bayar di tempat</span>
          </label>
          <div>
            <button className="rounded-full bg-primary px-5 py-2.5 text-body-md font-semibold text-on-primary">
              Simpan Pengaturan Checkout
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
