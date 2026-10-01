import "server-only";

const POSTGREST_URL = process.env.POSTGREST_URL ?? "http://localhost:5430";

export interface ManualPaymentSettings {
  enabled: boolean;
  bankName: string;
  accountNumber: string;
  accountHolder: string;
  qrisLabel: string;
  instructions: string;
  codEnabled: boolean;
  paymentMethods: PaymentMethodSettings[];
}

export interface PaymentMethodSettings {
  id: string;
  type: "bank" | "qris";
  label: string;
  bankName: string;
  accountNumber: string;
  accountHolder: string;
  qrisLabel: string;
  enabled: boolean;
}

export const DEFAULT_MANUAL_PAYMENT: ManualPaymentSettings = {
  enabled: true,
  bankName: "",
  accountNumber: "",
  accountHolder: "",
  qrisLabel: "",
  instructions: "Silakan lakukan pembayaran sesuai instruksi toko. Pesanan akan diproses setelah admin toko memverifikasi pembayaran.",
  codEnabled: true,
  paymentMethods: [],
};

export async function getManualPaymentSettings(tenantId: string): Promise<ManualPaymentSettings> {
  try {
    const response = await fetch(
      `${POSTGREST_URL}/theme_settings?tenant_id=eq.${encodeURIComponent(tenantId)}&select=content_json&limit=1`,
      { cache: "no-store" },
    );
    if (!response.ok) return DEFAULT_MANUAL_PAYMENT;
    const row = (await response.json())[0];
    const raw = row?.content_json?.manualPayment ?? {};
    const rawMethods = Array.isArray(raw.paymentMethods) ? raw.paymentMethods : [];
    const paymentMethods: PaymentMethodSettings[] = rawMethods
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
      .filter((entry: PaymentMethodSettings) => entry.id && entry.enabled);

    if (paymentMethods.length === 0) {
      if (raw.bankName || raw.accountNumber || raw.accountHolder) {
        paymentMethods.push({
          id: "legacy-bank",
          type: "bank",
          label: "Transfer Bank",
          bankName: String(raw.bankName ?? ""),
          accountNumber: String(raw.accountNumber ?? ""),
          accountHolder: String(raw.accountHolder ?? ""),
          qrisLabel: "",
          enabled: true,
        });
      }
      if (raw.qrisLabel) {
        paymentMethods.push({
          id: "legacy-qris",
          type: "qris",
          label: "QRIS",
          bankName: "",
          accountNumber: "",
          accountHolder: "",
          qrisLabel: String(raw.qrisLabel ?? ""),
          enabled: true,
        });
      }
    }

    return {
      enabled: raw.enabled !== false,
      bankName: String(raw.bankName ?? ""),
      accountNumber: String(raw.accountNumber ?? ""),
      accountHolder: String(raw.accountHolder ?? ""),
      qrisLabel: String(raw.qrisLabel ?? ""),
      instructions: String(raw.instructions ?? DEFAULT_MANUAL_PAYMENT.instructions),
      codEnabled: raw.codEnabled !== false,
      paymentMethods,
    };
  } catch {
    return DEFAULT_MANUAL_PAYMENT;
  }
}
