// Customer logout — clear session cookie and redirect
import { NextResponse } from "next/server";
import { clearCustomerSession } from "@/lib/customer-session";

export async function POST() {
  await clearCustomerSession();
  return NextResponse.json({ ok: true });
}

export async function GET() {
  await clearCustomerSession();
  return NextResponse.redirect(new URL("/", "http://localhost:3000"));
}
