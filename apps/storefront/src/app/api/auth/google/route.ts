import { randomBytes } from "crypto";
import { NextRequest, NextResponse } from "next/server";
import { TENANT_HEADER } from "@/lib/tenant";

export async function GET(request: NextRequest) {
  const clientId = process.env.GOOGLE_CLIENT_ID;
  const tenantId = request.headers.get(TENANT_HEADER);
  if (!clientId || !tenantId) return NextResponse.redirect(new URL("/auth?error=google_not_configured", request.url));
  const nonce = randomBytes(24).toString("base64url");
  const state = `${nonce}.${Buffer.from(tenantId).toString("base64url")}`;
  const redirectUri = new URL("/api/auth/google/callback", request.url).toString();
  const url = new URL("https://accounts.google.com/o/oauth2/v2/auth");
  url.searchParams.set("client_id", clientId);
  url.searchParams.set("redirect_uri", redirectUri);
  url.searchParams.set("response_type", "code");
  url.searchParams.set("scope", "openid email profile");
  url.searchParams.set("state", state);
  url.searchParams.set("prompt", "select_account");
  const response = NextResponse.redirect(url);
  response.cookies.set("customer_google_oauth_state", state, {
    httpOnly: true, sameSite: "lax", secure: process.env.NODE_ENV === "production", path: "/", maxAge: 600,
  });
  return response;
}
