import { NextResponse } from "next/server";

export async function POST() {
  return NextResponse.json(
    { error: "Gunakan alur Billing UI agar transaksi tercatat dan diverifikasi melalui Midtrans." },
    { status: 410 },
  );
}
