import "server-only";
import { createTransport } from "nodemailer";
import type { AdminOrder } from "./insforge-orders";
import type { AdminOrderItem } from "./insforge-orders-detail";

const POSTGREST_URL = process.env.POSTGREST_URL ?? "http://localhost:5430";
const SMTP_HOST = process.env.SMTP_HOST ?? "localhost";
const SMTP_PORT = Number(process.env.SMTP_PORT ?? "1025");
const SMTP_FROM = process.env.SMTP_FROM ?? "info@midsite.id";
const SMTP_USER = process.env.SMTP_USER ?? "";
const SMTP_PASS = process.env.SMTP_PASS ?? "";

const transporter = createTransport({
  host: SMTP_HOST,
  port: SMTP_PORT,
  secure: SMTP_PORT === 465,
  ...(SMTP_USER ? { auth: { user: SMTP_USER, pass: SMTP_PASS } } : { ignoreTLS: true }),
});

async function emailEnabled(tenantId: string, key: "emailOrderPaid" | "emailShipped" | "emailCancelled") {
  const res = await fetch(
    `${POSTGREST_URL}/theme_settings?tenant_id=eq.${tenantId}&select=content_json&limit=1`,
    { cache: "no-store" },
  );
  if (!res.ok) return true;
  const rows = await res.json();
  return rows[0]?.content_json?.emailPrefs?.[key] !== false;
}

export async function sendOrderStatusEmail(
  order: AdminOrder,
  items: AdminOrderItem[],
  status: string,
): Promise<void> {
  const prefKey =
    status === "paid"
      ? "emailOrderPaid"
      : status === "shipped"
        ? "emailShipped"
        : status === "cancelled"
          ? "emailCancelled"
          : null;
  if (!prefKey || !(await emailEnabled(order.tenant_id, prefKey))) return;

  const labels: Record<string, { subject: string; heading: string; message: string }> = {
    paid: {
      subject: `Pembayaran Pesanan #${order.id.slice(0, 8).toUpperCase()} Berhasil`,
      heading: "Pembayaran Berhasil",
      message: "Pembayaran Anda telah dikonfirmasi. Pesanan akan segera diproses.",
    },
    shipped: {
      subject: `Pesanan #${order.id.slice(0, 8).toUpperCase()} Sedang Dikirim`,
      heading: "Pesanan Sedang Dikirim",
      message: `Pesanan telah diserahkan ke ${order.shipping_courier || "kurir"} ${order.shipping_service || ""}.`,
    },
    cancelled: {
      subject: `Pesanan #${order.id.slice(0, 8).toUpperCase()} Dibatalkan`,
      heading: "Pesanan Dibatalkan",
      message: "Pesanan Anda telah dibatalkan. Hubungi toko jika membutuhkan informasi lebih lanjut.",
    },
  };
  const content = labels[status];
  if (!content) return;

  const itemHtml = items
    .map((item) => `<li>${item.product_title} × ${item.quantity}</li>`)
    .join("");

  const sent = await transporter.sendMail({
    from: SMTP_FROM,
    to: order.customer_email,
    subject: content.subject,
    html: `
      <div style="font-family:Arial,sans-serif;max-width:600px;margin:auto">
        <h2 style="color:#00535b">${content.heading}</h2>
        <p>Halo ${order.customer_name || "Customer"},</p>
        <p>${content.message}</p>
        ${itemHtml ? `<ul>${itemHtml}</ul>` : ""}
        <p><strong>Total: Rp ${order.total_idr.toLocaleString("id-ID")}</strong></p>
        <p style="color:#6f797a;font-size:12px">Midsite — Platform E-commerce UMKM Indonesia</p>
      </div>
    `,
  }).then(() => true).catch((error) => {
    console.error("[admin-email] send failed", error);
    return false;
  });

  await fetch(`${POSTGREST_URL}/email_log`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      order_id: order.id,
      email_type: `order_${status}`,
      recipient: order.customer_email,
      status: sent ? "sent" : "failed",
    }),
  }).catch(() => {});
}
