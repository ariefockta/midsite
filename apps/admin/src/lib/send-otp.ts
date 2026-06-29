import "server-only";

const RESEND_API_KEY = process.env.SMTP_PASS ?? ""; // re_xxx
const SMTP_FROM = process.env.SMTP_FROM ?? "onboarding@resend.dev";
const POSTGREST_URL = process.env.POSTGREST_URL ?? "http://localhost:5430";
const INSFORGE_SERVICE_KEY = process.env.INSFORGE_SERVICE_KEY ?? "";

function svcHeaders(): HeadersInit {
  return {
    "Content-Type": "application/json",
    ...(INSFORGE_SERVICE_KEY ? { Authorization: `Bearer ${INSFORGE_SERVICE_KEY}` } : {}),
    Prefer: "return=representation",
  };
}

/**
 * Generate 6-digit OTP, store in DB, send via Resend API.
 */
export async function sendOtp(email: string): Promise<string> {
  const code = String(Math.floor(100000 + Math.random() * 900000));
  const expiresAt = new Date(Date.now() + 10 * 60 * 1000).toISOString();

  // Store in DB
  const storeRes = await fetch(`${POSTGREST_URL}/email_otp`, {
    method: "POST",
    headers: svcHeaders(),
    body: JSON.stringify({ email, code, expires_at: expiresAt, verified: false }),
  });
  if (!storeRes.ok) {
    console.error("[send-otp] Failed to store OTP:", await storeRes.text());
    throw new Error("Gagal menyimpan kode OTP");
  }

  // Send via Resend HTTP API
  if (RESEND_API_KEY && RESEND_API_KEY.startsWith("re_")) {
    try {
      const res = await fetch("https://api.resend.com/emails", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${RESEND_API_KEY}`,
        },
        body: JSON.stringify({
          from: SMTP_FROM,
          to: [email],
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
        }),
      });
      if (!res.ok) {
        const err = await res.text();
        console.error("[send-otp] Resend API error:", err);
      }
    } catch (e) {
      console.error("[send-otp] Email send failed:", e);
    }
  } else {
    console.log(`[send-otp] DEV MODE — OTP for ${email}: ${code}`);
  }

  return code;
}

/**
 * Verify OTP code from DB.
 */
export async function verifyOtp(email: string, code: string): Promise<boolean> {
  const now = new Date().toISOString();
  const res = await fetch(
    `${POSTGREST_URL}/email_otp?email=eq.${encodeURIComponent(email)}&code=eq.${encodeURIComponent(code)}&verified=eq.false&expires_at=gte.${encodeURIComponent(now)}&order=created_at.desc&limit=1`,
    { headers: svcHeaders(), cache: "no-store" },
  );
  if (!res.ok) return false;
  const rows = await res.json();
  if (!rows || rows.length === 0) return false;

  // Mark as verified
  await fetch(`${POSTGREST_URL}/email_otp?id=eq.${rows[0].id}`, {
    method: "PATCH",
    headers: svcHeaders(),
    body: JSON.stringify({ verified: true }),
  });
  return true;
}
