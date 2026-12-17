import "server-only";
import { randomInt } from "node:crypto";
import { createTransport } from "nodemailer";
import { query } from "@midsite/database";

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

/** Generate a six-digit OTP, persist it in PostgreSQL, then send it by SMTP. */
export async function sendOtp(email: string): Promise<string> {
  const normalizedEmail = email.trim().toLowerCase();
  const code = String(randomInt(100_000, 1_000_000));
  const expiresAt = new Date(Date.now() + 10 * 60 * 1000);

  try {
    await query(
      `INSERT INTO email_otp (email, code, expires_at, verified)
       VALUES ($1, $2, $3, false)`,
      [normalizedEmail, code, expiresAt],
    );
  } catch {
    console.error("[send-otp] Failed to store OTP");
    throw new Error("Gagal menyimpan kode OTP");
  }

  try {
    await transporter.sendMail({
      from: SMTP_FROM,
      to: normalizedEmail,
      subject: "Kode Verifikasi Midsite",
      html: `
        <div style="font-family:sans-serif;max-width:480px;margin:0 auto;padding:32px">
          <h2 style="color:#00535b;margin-bottom:8px">Verifikasi Email Anda</h2>
          <p style="color:#3e494a;font-size:16px">Gunakan kode berikut untuk menyelesaikan pendaftaran:</p>
          <div style="background:#f1f4f9;padding:24px;border-radius:12px;text-align:center;margin:24px 0">
            <span style="font-size:36px;font-weight:bold;letter-spacing:8px;color:#00535b">${code}</span>
          </div>
          <p style="color:#6f797a;font-size:14px">Kode ini berlaku selama 10 menit. Jangan bagikan kode ini kepada siapapun.</p>
          <hr style="border:none;border-top:1px solid #bec8ca;margin:24px 0"/>
          <p style="color:#6f797a;font-size:12px">Midsite — Platform E-commerce UMKM Indonesia</p>
        </div>
      `,
    });
  } catch (error) {
    console.error("[send-otp] Email send failed:", error);
  }

  return code;
}

/** Atomically consume one matching, unused, unexpired OTP. */
export async function verifyOtp(email: string, code: string): Promise<boolean> {
  const result = await query<{ id: string }>(
    `WITH candidate AS (
       SELECT id, email FROM email_otp
       WHERE lower(email) = $1 AND code = $2 AND verified = false AND expires_at >= now()
         AND EXISTS (SELECT 1 FROM auth_user WHERE lower(auth_user.email) = lower(email_otp.email))
       ORDER BY created_at DESC
       LIMIT 1
       FOR UPDATE SKIP LOCKED
     ), consumed AS (
       UPDATE email_otp AS otp SET verified = true
       FROM candidate WHERE otp.id = candidate.id
       RETURNING lower(otp.email) AS email
     )
     UPDATE auth_user SET email_verified = true, updated_at = now()
     FROM consumed WHERE lower(auth_user.email) = consumed.email
     RETURNING auth_user.id`,
    [email.trim().toLowerCase(), code],
  );
  return result.rows.length > 0;
}
