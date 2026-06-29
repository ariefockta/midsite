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
}

export const DEFAULT_MANUAL_PAYMENT: ManualPaymentSettings = {
  enabled: true,
  bankName: "",
  accountNumber: "",
  accountHolder: "",
  qrisLabel: "",
  instructions: "Silakan lakukan pembayaran sesuai instruksi toko. Pesanan akan diproses setelah admin toko memverifikasi pembayaran.",
  codEnabled: true,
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
    return {
      enabled: raw.enabled !== false,
      bankName: String(raw.bankName ?? ""),
      accountNumber: String(raw.accountNumber ?? ""),
      accountHolder: String(raw.accountHolder ?? ""),
      qrisLabel: String(raw.qrisLabel ?? ""),
      instructions: String(raw.instructions ?? DEFAULT_MANUAL_PAYMENT.instructions),
      codEnabled: raw.codEnabled !== false,
    };
  } catch {
    return DEFAULT_MANUAL_PAYMENT;
  }
}
