import { randomBytes } from "crypto";
import { NextRequest, NextResponse } from "next/server";
import { setCustomerSession } from "@/lib/customer-session";
import { serviceHeaders } from "@/lib/postgrest-service";

const POSTGREST_URL = process.env.POSTGREST_URL ?? "http://localhost:5430";

export async function GET(request: NextRequest) {
  const code = request.nextUrl.searchParams.get("code");
  const state = request.nextUrl.searchParams.get("state");
  const expectedState = request.cookies.get("customer_google_oauth_state")?.value;
  if (!code || !state || state !== expectedState) return NextResponse.redirect(new URL("/auth?error=invalid_oauth_state", request.url));
  const tenantId = Buffer.from(state.split(".")[1] ?? "", "base64url").toString("utf8");
  if (!tenantId) return NextResponse.redirect(new URL("/auth?error=tenant_missing", request.url));

  const redirectUri = new URL("/api/auth/google/callback", request.url).toString();
  const tokenResponse = await fetch("https://oauth2.googleapis.com/token", {
    method: "POST",
    headers: { "Content-Type": "application/x-www-form-urlencoded" },
    body: new URLSearchParams({
      code,
      client_id: process.env.GOOGLE_CLIENT_ID ?? "",
      client_secret: process.env.GOOGLE_CLIENT_SECRET ?? "",
      redirect_uri: redirectUri,
      grant_type: "authorization_code",
    }),
  });
  if (!tokenResponse.ok) return NextResponse.redirect(new URL("/auth?error=google_token_failed", request.url));
  const token = await tokenResponse.json();
  const profileResponse = await fetch("https://openidconnect.googleapis.com/v1/userinfo", {
    headers: { Authorization: `Bearer ${token.access_token}` },
  });
  const profile = await profileResponse.json() as { sub: string; email: string; name?: string; email_verified?: boolean };
  if (!profileResponse.ok || !profile.email || profile.email_verified === false) return NextResponse.redirect(new URL("/auth?error=google_profile_failed", request.url));

  const email = profile.email.toLowerCase();
  let customerResponse = await fetch(
    `${POSTGREST_URL}/customer?tenant_id=eq.${encodeURIComponent(tenantId)}&email=eq.${encodeURIComponent(email)}&select=id,email,name&limit=1`,
    { headers: serviceHeaders(), cache: "no-store" },
  );
  let customer = customerResponse.ok ? (await customerResponse.json())[0] : null;
  if (!customer) {
    customerResponse = await fetch(`${POSTGREST_URL}/customer`, {
      method: "POST",
      headers: serviceHeaders({ "Content-Type": "application/json", Prefer: "return=representation" }),
      body: JSON.stringify({
        tenant_id: tenantId,
        email,
        name: profile.name ?? "",
        phone: "",
        password_hash: `google:${randomBytes(32).toString("base64url")}`,
      }),
    });
    if (!customerResponse.ok) return NextResponse.redirect(new URL("/auth?error=customer_create_failed", request.url));
    customer = (await customerResponse.json())[0];
  }
  await setCustomerSession({ id: customer.id, email: customer.email, name: customer.name, tenantId });
  const response = NextResponse.redirect(new URL("/account/profile?complete=phone", request.url));
  response.cookies.delete("customer_google_oauth_state");
  return response;
}
