import { NextResponse } from "next/server";
import { clearSession } from "@/lib/session";

export async function POST() {
  await clearSession();
  return NextResponse.redirect(new URL("/login", "http://localhost:3001"));
}

export async function GET() {
  await clearSession();
  return NextResponse.redirect(new URL("/login", "http://localhost:3001"));
}
