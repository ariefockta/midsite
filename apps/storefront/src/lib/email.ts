// Email transaksional (Req 17.1-17.6)
// Kirim via SMTP ke MailHog (dev) atau SES/Postmark (production)
// MailHog UI: http://localhost:8025

import "server-only";
import { createTransport } from "nodemailer";

const SMTP_HOST = process.env.SMTP_HOST ?? "localhost";
const SMTP_PORT = Number(process.env.SMTP_PORT ?? "1025");
const SMTP_FROM = process.env.SMTP_FROM ?? "noreply@midsite.local";
const SMTP_USER = process.env.SMTP_USER ?? "";
const SMTP_PASS = process.env.SMTP_PASS ?? "";

const isProduction = SMTP_PORT !== 1025 && SMTP_USER !== "";

const transporter = createTransport({
  host: SMTP_HOST,
  port: SMTP_PORT,
  secure: SMTP_PORT === 465,
  ...(isProduction
    ? { auth: { user: SMTP_USER, pass: SMTP_PASS } }
    : { ignoreTLS: true }),
});

export interface EmailPayload {
  to: string;
  subject: string;
  html: string;
}

export async function sendEmail(payload: EmailPayload): Promise<boolean> {
  try {
    await transporter.sendMail({
      from: SMTP_FROM,
      to: payload.to,
      subject: payload.subject,
      html: payload.html,
    });
    return true;
  } catch (e) {
    console.error("[email] Send failed:", e);
    return false;
  }
}

// --- Email templates ---

export function orderConfirmationEmail(order: {
  id: string;
  customerName: string;
  totalIdr: number;
  items: Array<{ title: string; qty: number; price: number }>;
}): EmailPayload {
  const itemsHtml = order.items
    .map((i) => `<tr><td>${i.title}</td><td>×${i.qty}</td><td>Rp ${i.price.toLocaleString("id-ID")}</td></tr>`)
    .join("");

  return {
    to: "", // filled by caller
    subject: `Konfirmasi Pesanan #${order.id.slice(0, 8).toUpperCase()}`,
    html: `
      <div style="font-family:sans-serif;max-width:600px;margin:0 auto">
        <h2 style="color:#00535b">Pesanan Dikonfirmasi!</h2>
        <p>Halo ${order.customerName},</p>
        <p>Terima kasih atas pesanan Anda. Berikut ringkasannya:</p>
        <table style="width:100%;border-collapse:collapse;margin:16px 0">
          <thead><tr style="border-bottom:1px solid #bec8ca"><th align="left">Item</th><th>Qty</th><th align="right">Harga</th></tr></thead>
          <tbody>${itemsHtml}</tbody>
        </table>
        <p style="font-size:18px;font-weight:bold;color:#8e4e14">Total: Rp ${order.totalIdr.toLocaleString("id-ID")}</p>
        <p style="color:#3e494a;font-size:14px">Order ID: #${order.id.slice(0, 8).toUpperCase()}</p>
        <hr style="border:none;border-top:1px solid #bec8ca;margin:24px 0"/>
        <p style="color:#6f797a;font-size:12px">Email ini dikirim otomatis oleh Midsite. Jangan membalas email ini.</p>
      </div>
    `,
  };
}

export function orderShippedEmail(order: {
  id: string;
  customerName: string;
  waybillNumber: string;
  courierName: string;
}): EmailPayload {
  return {
    to: "",
    subject: `Pesanan #${order.id.slice(0, 8).toUpperCase()} Sedang Dikirim`,
    html: `
      <div style="font-family:sans-serif;max-width:600px;margin:0 auto">
        <h2 style="color:#00535b">Pesanan Dikirim! 🚚</h2>
        <p>Halo ${order.customerName},</p>
        <p>Pesanan Anda sedang dalam perjalanan.</p>
        <div style="background:#f1f4f9;padding:16px;border-radius:8px;margin:16px 0">
          <p><strong>Kurir:</strong> ${order.courierName}</p>
          <p><strong>No. Resi:</strong> ${order.waybillNumber}</p>
        </div>
        <p style="color:#6f797a;font-size:12px">Midsite — Platform E-commerce UMKM Indonesia</p>
      </div>
    `,
  };
}

export function orderCancelledEmail(order: {
  id: string;
  customerName: string;
  reason?: string;
}): EmailPayload {
  return {
    to: "",
    subject: `Pesanan #${order.id.slice(0, 8).toUpperCase()} Dibatalkan`,
    html: `
      <div style="font-family:sans-serif;max-width:600px;margin:0 auto">
        <h2 style="color:#ba1a1a">Pesanan Dibatalkan</h2>
        <p>Halo ${order.customerName},</p>
        <p>Pesanan #${order.id.slice(0, 8).toUpperCase()} telah dibatalkan${order.reason ? `: ${order.reason}` : "."}</p>
        <p>Jika Anda melakukan pembayaran, dana akan dikembalikan dalam 3-5 hari kerja.</p>
        <p style="color:#6f797a;font-size:12px">Midsite — Platform E-commerce UMKM Indonesia</p>
      </div>
    `,
  };
}
