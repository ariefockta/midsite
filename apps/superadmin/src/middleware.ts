import { NextRequest, NextResponse } from "next/server";

export const config = {
  matcher: ["/((?!_next/|.*\\..*|login).*)"],
};

function base64UrlToBytes(value: string): ArrayBuffer {
  const normalized = value.replace(/-/g, "+").replace(/_/g, "/");
  const padded = normalized.padEnd(Math.ceil(normalized.length / 4) * 4, "=");
  const bytes = Uint8Array.from(atob(padded), (char) => char.charCodeAt(0));
  return bytes.buffer as ArrayBuffer;
}

async function validSession(token: string | undefined): Promise<boolean> {
  if (!token) return false;
  const [payload, supplied] = token.split(".");
  if (!payload || !supplied) return false;
  const secret = process.env.SA_SESSION_SECRET;
  if (!secret) {
    if (process.env.NODE_ENV === "production") {
      throw new Error("SA_SESSION_SECRET must be set in production");
    }
    throw new Error("SA_SESSION_SECRET must be set");
  }
  if (process.env.NODE_ENV === "production" && secret.length < 32) return false;
  const key = await crypto.subtle.importKey(
    "raw",
    new TextEncoder().encode(secret),
    { name: "HMAC", hash: "SHA-256" },
    false,
    ["verify"],
  );
  const verified = await crypto.subtle.verify(
    "HMAC",
    key,
    base64UrlToBytes(supplied),
    new TextEncoder().encode(payload),
  );
  if (!verified) return false;
  try {
    const decoded = JSON.parse(new TextDecoder().decode(base64UrlToBytes(payload))) as { exp?: number; username?: string };
    const expectedUsername = process.env.SA_USERNAME;
    if (!expectedUsername) {
      if (process.env.NODE_ENV === "production") {
        throw new Error("SA_USERNAME must be set in production");
      }
      throw new Error("SA_USERNAME must be set");
    }
    return typeof decoded.exp === "number"
      && decoded.exp > Math.floor(Date.now() / 1000)
      && decoded.username === expectedUsername;
  } catch {
    return false;
  }
}

export async function middleware(req: NextRequest) {
  const session = req.cookies.get("sa_session")?.value;
  if (!(await validSession(session))) {
    const loginUrl = new URL("/login", req.url);
    return secure(NextResponse.redirect(loginUrl));
  }

  return secure(NextResponse.next());
}

function secure(response: NextResponse) {
  response.headers.set("X-Content-Type-Options", "nosniff");
  response.headers.set("X-Frame-Options", "DENY");
  response.headers.set("Referrer-Policy", "no-referrer");
  response.headers.set("Permissions-Policy", "camera=(), microphone=(), geolocation=()");
  response.headers.set("Cross-Origin-Opener-Policy", "same-origin");
  return response;
}
