import { NextRequest, NextResponse } from "next/server";
import { fetchTenantBySubdomain, parseSubdomainFromHost } from "./lib/insforge";
import { SUBDOMAIN_HEADER, TENANT_HEADER } from "./lib/tenant";
import { checkRateLimit, RATE_LIMITS } from "./lib/rate-limit";

// Resolusi tenant tunggal di edge: Host -> tenant_id.
// Lihat design.md "Tenant Isolation Strategy / Lapisan 1".
//
// Untuk dev: subdomain "demo" akan dipetakan ke tenant seed; akses via
// http://demo.localhost:3000.

export const config = {
  // Skip static dan _next agar middleware ringan
  matcher: ["/((?!_next/|_vercel|.*\\..*).*)"],
};

export async function middleware(req: NextRequest) {
  // --- Rate Limiting for API routes ---
  if (req.nextUrl.pathname.startsWith("/api/")) {
    const ip = req.headers.get("x-forwarded-for")?.split(",")[0]?.trim()
      ?? req.headers.get("x-real-ip")
      ?? "unknown";
    const path = req.nextUrl.pathname;

    // Select rate limit based on endpoint
    let config_rl = RATE_LIMITS.general;
    if (path.includes("/checkout") || path === "/checkout") config_rl = RATE_LIMITS.checkout;
    else if (path.includes("/track")) config_rl = RATE_LIMITS.track;
    else if (path.includes("/auth")) config_rl = RATE_LIMITS.auth;
    else if (path.includes("/webhooks")) config_rl = RATE_LIMITS.webhook;

    const result = checkRateLimit(`${ip}:${path}`, config_rl);
    if (!result.allowed) {
      return NextResponse.json(
        { error: "Too many requests. Please try again later." },
        {
          status: 429,
          headers: {
            "Retry-After": String(Math.ceil((result.resetAt - Date.now()) / 1000)),
            "X-RateLimit-Remaining": "0",
          },
        },
      );
    }
  }

  // --- Rate limit checkout form submission ---
  if (req.method === "POST" && req.nextUrl.pathname === "/checkout") {
    const ip = req.headers.get("x-forwarded-for")?.split(",")[0]?.trim()
      ?? req.headers.get("x-real-ip")
      ?? "unknown";
    const result = checkRateLimit(`${ip}:checkout-post`, RATE_LIMITS.checkout);
    if (!result.allowed) {
      return NextResponse.json(
        { error: "Terlalu banyak percobaan. Coba lagi nanti." },
        { status: 429 },
      );
    }
  }

  const host = req.headers.get("host");
  const subdomain = parseSubdomainFromHost(host);

  const res = NextResponse.next();

  // Default: tanpa subdomain berarti landing platform (kami biarkan landing).
  if (!subdomain) {
    res.headers.set(SUBDOMAIN_HEADER, "");
    res.headers.set(TENANT_HEADER, "");
    return res;
  }

  try {
    const tenant = await fetchTenantBySubdomain(subdomain);
    res.headers.set(SUBDOMAIN_HEADER, subdomain);
    res.headers.set(TENANT_HEADER, tenant?.id ?? "");
  } catch {
    res.headers.set(SUBDOMAIN_HEADER, subdomain);
    res.headers.set(TENANT_HEADER, "");
  }

  return res;
}
