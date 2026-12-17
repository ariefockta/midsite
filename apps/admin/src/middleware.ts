import { NextRequest, NextResponse } from "next/server";
import { auth } from "@/lib/auth";


export async function middleware(req: NextRequest) {
  const { pathname } = req.nextUrl;

  // Allow login, logout, onboarding, verify without session
  if (
    pathname.startsWith("/login") ||
    pathname.startsWith("/logout") ||
    pathname.startsWith("/onboarding") ||
    pathname.startsWith("/verify")
  ) {
    const res = NextResponse.next();
    res.headers.set("x-pathname", pathname);
    return secure(res);
  }

  // Verify Better Auth session
  const session = await auth.api.getSession({
    headers: req.headers,
  });

  if (!session) {
    const url = req.nextUrl.clone();
    url.pathname = "/login";
    return secure(NextResponse.redirect(url));
  }

  const res = NextResponse.next();
  res.headers.set("x-pathname", pathname);
  res.headers.set("x-user-id", session.user.id);
  res.headers.set("x-user-email", session.user.email);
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

export const config = {
  matcher: ["/((?!_next/|_vercel|api/|.*\\..*).*)"],
};


