import { NextRequest, NextResponse } from "next/server";
import { auth } from "@/lib/auth";

export async function GET(request: NextRequest) {
  const code = request.nextUrl.searchParams.get("code");
  const state = request.nextUrl.searchParams.get("state");
  const expectedState = request.cookies.get("admin_google_oauth_state")?.value;
  if (!code || !state || state !== expectedState) {
    return NextResponse.redirect(new URL("/login?error=invalid_oauth_state", request.url));
  }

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
  if (!tokenResponse.ok) {
    return NextResponse.redirect(new URL("/login?error=google_token_failed", request.url));
  }
  const token = await tokenResponse.json();
  const profileResponse = await fetch("https://openidconnect.googleapis.com/v1/userinfo", {
    headers: { Authorization: `Bearer ${token.access_token}` },
  });
  if (!profileResponse.ok) {
    return NextResponse.redirect(new URL("/login?error=google_profile_failed", request.url));
  }
  const profile = await profileResponse.json() as { sub: string; email: string; email_verified?: boolean };
  if (!profile.email || profile.email_verified === false) {
    return NextResponse.redirect(new URL("/login?error=google_email_unverified", request.url));
  }

  // Sign in with Better Auth using the Google profile email
  const signInRes = await fetch(`${process.env.BETTER_AUTH_URL ?? "http://localhost:4801"}/api/auth/sign-in/email`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ email: profile.email.toLowerCase(), password: "" }),
  });

  if (!signInRes.ok) {
    return NextResponse.redirect(new URL("/login?error=google_account_not_found", request.url));
  }

  const data = await signInRes.json();
  const tokenStr = data.token as string;

  const response = NextResponse.redirect(new URL("/", request.url));
  response.cookies.set("better-auth.session_token", tokenStr, {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    path: "/",
    maxAge: 60 * 60 * 24 * 7,
  });
  response.cookies.delete("admin_google_oauth_state");
  return response;
}
