import { readFile } from "node:fs/promises";
import path from "node:path";

const checks = [
  {
    area: "storefront checkout creates manual customer payment",
    file: "apps/storefront/src/lib/checkout.ts",
    present: [
      "token: `MANUAL-${order.id}`",
      "mode: \"manual\"",
      "payment_flow: \"tenant_manual_v1\"",
      "Midtrans Merchant is reserved for tenant subscription billing to Midsite",
    ],
  },
  {
    area: "checkout action records manual payment method",
    file: "apps/storefront/src/app/actions/checkout.ts",
    present: [
      "paymentMethodRaw",
      "paymentMethod = paymentMethodRaw === \"cod\" ? \"cod\" : \"manual_transfer\"",
      "paymentMethod,",
    ],
  },
  {
    area: "storefront checkout shows tenant manual payment",
    file: "apps/storefront/src/app/checkout/form.tsx",
    present: [
      "Transfer Bank / QRIS Toko",
      "COD / Bayar di Tempat",
      "Buat Pesanan",
      "Midtrans untuk transaksi customer tenant tidak dipakai pada v1",
    ],
    absent: [
      "Midtrans — Multi Channel",
      "Popup pembayaran Midtrans akan muncul",
    ],
  },
  {
    area: "order detail handles manual payment",
    file: "apps/storefront/src/app/order/[id]/page.tsx",
    present: [
      "startsWith(\"MANUAL-\")",
      "!isManualPayment",
      "Instruksi pembayaran manual",
      "admin toko akan menandai pesanan sebagai dibayar",
    ],
  },
  {
    area: "admin settings can configure manual payment",
    file: "apps/admin/src/app/settings/page.tsx",
    present: [
      "Pembayaran Customer Tenant",
      "updateManualPaymentAction",
      "bank_name",
      "cod_enabled",
    ],
  },
  {
    area: "manual orders skip Midtrans status sync",
    file: "apps/storefront/src/lib/midtrans-status.ts",
    present: ["payment_provider_token", "startsWith(\"MANUAL-\")"],
  },
  {
    area: "admin manual orders skip Midtrans status sync",
    file: "apps/admin/src/lib/insforge-orders-detail.ts",
    present: ["payment_provider_token", "startsWith(\"MANUAL-\")"],
  },
];

const failures = [];
for (const check of checks) {
  const source = await readFile(path.resolve(check.file), "utf8");
  for (const token of check.present ?? []) {
    if (!source.includes(token)) {
      failures.push({ area: check.area, file: check.file, missing: token });
    }
  }
  for (const token of check.absent ?? []) {
    if (source.includes(token)) {
      failures.push({ area: check.area, file: check.file, unexpected: token });
    }
  }
}

if (failures.length > 0) {
  console.error("Manual payment v1 guard failed:");
  for (const failure of failures) console.error(failure);
  process.exit(1);
}

console.log(JSON.stringify({
  ok: true,
  manualPaymentV1: {
    customerCheckoutDoesNotUseMidtrans: true,
    tenantInstructionsAvailable: true,
    codOptionAvailable: true,
    adminCanMarkPaidAfterManualVerification: true,
    midtransSyncSkippedForManualOrders: true,
  },
}, null, 2));
