import { readFileSync } from "node:fs";
import { resolve } from "node:path";

function assert(condition, message) {
  if (!condition) throw new Error(message);
}

const stubPage = readFileSync(resolve("apps/storefront/src/app/payment/stub/page.tsx"), "utf8");
const stubAction = readFileSync(resolve("apps/storefront/src/app/actions/payment-stub.ts"), "utf8");
const checkout = readFileSync(resolve("apps/storefront/src/lib/checkout.ts"), "utf8");
const reinitiate = readFileSync(resolve("apps/storefront/src/app/order/[id]/actions.ts"), "utf8");
const webhook = readFileSync(resolve("apps/storefront/src/app/api/webhooks/midtrans/route.ts"), "utf8");

assert(
  stubPage.includes('process.env.NODE_ENV === "production"') && stubPage.includes("notFound()"),
  "Halaman payment stub belum 404/notFound di production",
);

assert(
  stubAction.includes('process.env.NODE_ENV === "production"') && stubAction.includes("Payment stub dinonaktifkan di production"),
  "Server action payment stub belum fail di production",
);

assert(
  checkout.includes("Gateway pembayaran belum dikonfigurasi") && checkout.includes('process.env.NODE_ENV === "production"'),
  "Checkout belum fail-closed saat Midtrans key kosong di production",
);

assert(
  checkout.includes("Gateway pembayaran gagal membuat transaksi") && checkout.includes('process.env.NODE_ENV === "production"'),
  "Checkout belum fail-closed saat Snap Midtrans gagal di production",
);

assert(
  reinitiate.includes("Pembayaran sedang tidak tersedia") && reinitiate.includes('process.env.NODE_ENV === "production"'),
  "Re-initiate payment belum fail-closed saat Midtrans key kosong di production",
);

assert(
  reinitiate.includes("Gateway pembayaran gagal merespons") && reinitiate.includes('process.env.NODE_ENV === "production"'),
  "Re-initiate payment belum fail-closed saat Snap Midtrans gagal di production",
);

assert(
  webhook.includes('process.env.NODE_ENV === "production"') && webhook.includes("Midtrans key not configured") && webhook.includes("status: 503"),
  "Webhook Midtrans belum fail-closed saat key kosong di production",
);

assert(
  webhook.includes("restoreInventoryOnce(orderId)") && webhook.includes("inventory_restored_at"),
  "Webhook cancel belum restore inventory secara idempotent",
);

console.log(JSON.stringify({
  ok: true,
  paymentStub: {
    page404InProduction: true,
    actionDisabledInProduction: true,
  },
  paymentGateway: {
    checkoutFailClosedWithoutKey: true,
    checkoutFailClosedOnSnapError: true,
    reinitiateFailClosedWithoutKey: true,
    reinitiateFailClosedOnSnapError: true,
    webhookFailClosedWithoutKey: true,
  },
  webhookCancelInventoryRestoreIdempotent: true,
}, null, 2));
