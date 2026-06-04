import { NextRequest, NextResponse } from "next/server";

// Proteksi sederhana: semua route selain /login, /logout, /onboarding butuh session
// cookie. Verifikasi token sebenarnya dilakukan di Insforge saat
// memanggil API; di sini kami hanya guard navigasi.

export const config = {
  matcher: ["/((?!_next/|_vercel|api/|.*\\..*).*)"],
};

export function middleware(req: NextRequest) {
  const { pathname } = req.nextUrl;

  // Allow login, logout, onboarding without session
  if (pathname.startsWith("/login") || pathname.startsWith("/logout") || pathname.startsWith("/onboarding")) {
    const res = NextResponse.next();
    res.headers.set("x-pathname", pathname);
    return res;
  }

  const hasSession = req.cookies.has("midsite_admin_user");
  if (!hasSession) {
    const url = req.nextUrl.clone();
    url.pathname = "/login";
    return NextResponse.redirect(url);
  }

  const res = NextResponse.next();
  res.headers.set("x-pathname", pathname);
  return res;
}
