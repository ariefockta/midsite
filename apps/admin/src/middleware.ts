import { NextRequest, NextResponse } from "next/server";

// Proteksi sederhana: semua route selain /login, /logout, /onboarding butuh session
// cookie. Verifikasi token sebenarnya dilakukan di Insforge saat
// memanggil API; di sini kami hanya guard navigasi.

export const config = {
  matcher: ["/((?!_next/|_vercel|api/|.*\\..*).*)"],
};

function bytesToBase64Url(bytes: Uint8Array): string {
  let binary = "";
  for (const byte of bytes) binary += String.fromCharCode(byte);
  return btoa(binary).replaceAll("+", "-").replaceAll("/", "_").replaceAll("=", "");
}

function textToBase64Url(value: string): string {
  return bytesToBase64Url(new TextEncoder().encode(value));
}

async function verifySignedSession(value: string): Promise<boolean> {
  const [payload, supplied] = value.split(".");
  if (!payload || !supplied) return false;
  const secret = process.env.ADMIN_SESSION_SECRET
    || process.env.SA_SESSION_SECRET;
  if (!secret) {
    if (process.env.NODE_ENV === "production") {
      throw new Error("ADMIN_SESSION_SECRET or SA_SESSION_SECRET must be set in production");
    }
    throw new Error("ADMIN_SESSION_SECRET or SA_SESSION_SECRET must be set");
  }
  const key = await crypto.subtle.importKey(
    "raw",
    new TextEncoder().encode(secret),
    { name: "HMAC", hash: "SHA-256" },
    false,
    ["verify"],
  );
  return crypto.subtle.verify(
    "HMAC",
    key,
    base64UrlToBytes(supplied),
    new TextEncoder().encode(payload),
  );
}

function base64UrlToBytes(value: string): ArrayBuffer {
  const normalized = value.replace(/-/g, "+").replace(/_/g, "/");
  const padded = normalized.padEnd(Math.ceil(normalized.length / 4) * 4, "=");
  return Uint8Array.from(atob(padded), (char) => char.charCodeAt(0)).buffer as ArrayBuffer;
}

async function signLegacySession(value: string): Promise<string> {
  const payload = textToBase64Url(value);
  const secret = process.env.ADMIN_SESSION_SECRET
    || process.env.SA_SESSION_SECRET;
  if (!secret) {
    if (process.env.NODE_ENV === "production") {
      throw new Error("ADMIN_SESSION_SECRET or SA_SESSION_SECRET must be set in production");
    }
    throw new Error("ADMIN_SESSION_SECRET or SA_SESSION_SECRET must be set");
  }
  const key = await crypto.subtle.importKey(
    "raw",
    new TextEncoder().encode(secret),
    { name: "HMAC", hash: "SHA-256" },
    false,
    ["sign"],
  );
  const signature = new Uint8Array(
    await crypto.subtle.sign("HMAC", key, new TextEncoder().encode(payload)),
  );
  return `${payload}.${bytesToBase64Url(signature)}`;
}

export async function middleware(req: NextRequest) {
  const { pathname } = req.nextUrl;

  // Allow login, logout, onboarding, verify without session
  if (pathname.startsWith("/login") || pathname.startsWith("/logout") || pathname.startsWith("/onboarding") || pathname.startsWith("/verify")) {
    const res = NextResponse.next();
    res.headers.set("x-pathname", pathname);
    return secure(res);
  }

  const userCookie = req.cookies.get("midsite_admin_user")?.value;
  if (!userCookie) {
    const url = req.nextUrl.clone();
    url.pathname = "/login";
    return secure(NextResponse.redirect(url));
  }

  const res = NextResponse.next();
  // One-time migration for sessions created before signed admin cookies.
  if (userCookie.startsWith("{")) {
    try {
      JSON.parse(userCookie);
      res.cookies.set("midsite_admin_user", await signLegacySession(userCookie), {
        httpOnly: true,
        sameSite: "lax",
        secure: process.env.NODE_ENV === "production",
        path: "/",
        maxAge: 60 * 60 * 24 * 30,
      });
    } catch {
      const url = req.nextUrl.clone();
      url.pathname = "/login";
      const redirect = NextResponse.redirect(url);
      redirect.cookies.delete("midsite_admin_user");
      return secure(redirect);
    }
  } else if (!(await verifySignedSession(userCookie))) {
    const url = req.nextUrl.clone();
    url.pathname = "/login";
    const redirect = NextResponse.redirect(url);
    redirect.cookies.delete("midsite_admin_user");
    return secure(redirect);
  }
  res.headers.set("x-pathname", pathname);
  return secure(res);
}

function secure(response: NextResponse) {
  response.headers.set("X-Content-Type-Options", "nosniff");
  response.headers.set("X-Frame-Options", "DENY");
  response.headers.set("Referrer-Policy", "strict-origin-when-cross-origin");
  response.headers.set("Permissions-Policy", "camera=(), microphone=(), geolocation=()");
  response.headers.set("Cross-Origin-Opener-Policy", "same-origin");
  return response;
}
