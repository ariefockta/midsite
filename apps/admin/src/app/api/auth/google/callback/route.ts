import { NextRequest, NextResponse } from "next/server";
import { setSession } from "@/lib/session";

const POSTGREST_URL = process.env.POSTGREST_URL ?? "http://localhost:5430";
const INSFORGE_SERVICE_KEY = process.env.INSFORGE_SERVICE_KEY ?? "";

export async function GET(request: NextRequest) {
  const code = request.nextUrl.searchParams.get("code");
  const state = request.nextUrl.searchParams.get("state");
  const expectedState = request.cookies.get("admin_google_oauth_state")?.value;
  if (!code || !state || state !== expectedState) return NextResponse.redirect(new URL("/login?error=invalid_oauth_state", request.url));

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
  if (!tokenResponse.ok) return NextResponse.redirect(new URL("/login?error=google_token_failed", request.url));
  const token = await tokenResponse.json();
  const profileResponse = await fetch("https://openidconnect.googleapis.com/v1/userinfo", {
    headers: { Authorization: `Bearer ${token.access_token}` },
  });
  if (!profileResponse.ok) return NextResponse.redirect(new URL("/login?error=google_profile_failed", request.url));
  const profile = await profileResponse.json() as { sub: string; email: string; email_verified?: boolean };
  if (!profile.email || profile.email_verified === false) return NextResponse.redirect(new URL("/login?error=google_email_unverified", request.url));

  const membershipResponse = await fetch(
    `${POSTGREST_URL}/user_membership?email=eq.${encodeURIComponent(profile.email.toLowerCase())}&status=eq.active&select=user_id&limit=1`,
    { headers: INSFORGE_SERVICE_KEY ? { Authorization: `Bearer ${INSFORGE_SERVICE_KEY}` } : {}, cache: "no-store" },
  );
  const membership = membershipResponse.ok ? (await membershipResponse.json())[0] : null;
  await setSession({
    accessToken: token.access_token,
    refreshToken: token.refresh_token ?? "",
    user: { id: membership?.user_id ?? profile.sub, email: profile.email.toLowerCase() },
  });
  const response = NextResponse.redirect(new URL(membership ? "/" : "/onboarding", request.url));
  response.cookies.delete("admin_google_oauth_state");
  return response;
}
