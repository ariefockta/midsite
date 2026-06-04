import { NextRequest, NextResponse } from "next/server";

export const config = {
  matcher: ["/((?!_next/|.*\\..*|login).*)"],
};

export function middleware(req: NextRequest) {
  const session = req.cookies.get("sa_session")?.value;

  // Any non-empty session means logged in (token set by login action)
  if (!session) {
    const loginUrl = new URL("/login", req.url);
    return NextResponse.redirect(loginUrl);
  }

  return NextResponse.next();
}
