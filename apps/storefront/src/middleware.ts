import { NextRequest, NextResponse } from "next/server";
import { SUBDOMAIN_HEADER, TENANT_HEADER } from "./lib/tenant";
import { checkRateLimit, RATE_LIMITS, type RateLimitConfig } from "./lib/rate-limit";

// Resolusi tenant tunggal di edge: Host -> tenant_id.
// Fetch ke PostgREST (port 5430) agar tidak butuh pg / node:util/types
// yang tidak didukung Next.js edge runtime.

export const config = {
  // Skip static dan _next agar middleware ringan
  matcher: ["/((?!_next/|_vercel|.*\\..*).*)"],
};

function parseSubdomainFromHost(host: string | null): string | null {
  if (!host) return null;
  const noPort = host.split(":")[0] ?? host;
  const parts = noPort.split(".");
  if (parts.length < 2) return null;
  const sub = parts[0];
  if (!sub || sub === "www") return null;
  return sub.toLowerCase();
}

export async function middleware(req: NextRequest) {
  // --- Rate Limiting for API routes ---
  if (req.nextUrl.pathname.startsWith("/api/")) {
    const ip = req.headers.get("x-forwarded-for")?.split(",")[0]?.trim()
      ?? req.headers.get("x-real-ip")
      ?? "unknown";
    const path = req.nextUrl.pathname;

    let config_rl: RateLimitConfig = RATE_LIMITS.general;
    if (path.includes("/checkout") || path === "/checkout") config_rl = RATE_LIMITS.checkout;
    else if (path.includes("/track")) config_rl = RATE_LIMITS.track;
    else if (path.includes("/auth")) config_rl = RATE_LIMITS.auth;
    else if (path.includes("/webhooks")) config_rl = RATE_LIMITS.webhook;

    const result = checkRateLimit(`${ip}:${path}`, config_rl);
    if (!result.allowed) {
      return secure(NextResponse.json(
        { error: "Too many requests. Please try again later." },
        {
          status: 429,
          headers: {
            "Retry-After": String(Math.ceil((result.resetAt - Date.now()) / 1000)),
            "X-RateLimit-Remaining": "0",
          },
        },
      ));
    }
  }

  // --- Rate limit checkout form submission ---
  if (req.method === "POST" && req.nextUrl.pathname === "/checkout") {
    const ip = req.headers.get("x-forwarded-for")?.split(",")[0]?.trim()
      ?? req.headers.get("x-real-ip")
      ?? "unknown";
    const result = checkRateLimit(`${ip}:checkout-post`, RATE_LIMITS.checkout);
    if (!result.allowed) {
      return secure(NextResponse.json(
        { error: "Terlalu banyak percobaan. Coba lagi nanti." },
        { status: 429 },
      ));
    }
  }

  const host = req.headers.get("host");
  const hostname = host?.split(":")[0]?.toLowerCase() ?? "";
  const isPlatformHost =
    hostname === "localhost"
    || hostname.endsWith(".localhost")
    || hostname === "midsite.id"
    || hostname.endsWith(".midsite.id");
  const detectedSubdomain = isPlatformHost ? parseSubdomainFromHost(host) : null;
  const defaultDevSubdomain =
    process.env.DEFAULT_TENANT_SUBDOMAIN?.trim()
    || (process.env.NODE_ENV === "development" ? "bear-thrift" : "");
  const subdomain = detectedSubdomain || defaultDevSubdomain || null;

  const res = NextResponse.next();

  // Production root tetap dapat dipakai sebagai landing platform. Di local
  // development, bare localhost:3000 diarahkan ke tenant default agar port
  // storefront tidak tertukar dengan landing app di port 3003.
  if (!subdomain) {
    res.headers.set(SUBDOMAIN_HEADER, "");
    res.headers.set(TENANT_HEADER, "");
    return secure(res);
  }

  // Resolve tenant via PostgREST fetch (edge-safe, no pg native module).
  let tenantId = "";
  let tenantSubdomain = subdomain;
  try {
    const pgRes = await fetch(
      `http://127.0.0.1:5430/tenant?select=id,subdomain,name,store_type&subdomain=eq.${encodeURIComponent(subdomain)}`,
      { cache: "no-store" },
    );
    if (pgRes.ok) {
      const rows = await pgRes.json();
      if (rows.length > 0) {
        tenantId = rows[0].id ?? "";
        tenantSubdomain = rows[0].subdomain ?? subdomain;
      }
    }
  } catch {
    // Biarkan tenantId kosong; subdomain tetap di-set ke header.
  }

  res.headers.set(SUBDOMAIN_HEADER, tenantSubdomain);
  res.headers.set(TENANT_HEADER, tenantId);

  return secure(res);
}

function secure(response: NextResponse) {
  response.headers.set("X-Content-Type-Options", "nosniff");
  response.headers.set("X-Frame-Options", "SAMEORIGIN");
  response.headers.set("Referrer-Policy", "strict-origin-when-cross-origin");
  response.headers.set("Permissions-Policy", "camera=(), microphone=(), geolocation=()");
  return response;
}
