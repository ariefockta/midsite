import { auth } from "@/lib/auth";
import { NextRequest, NextResponse } from "next/server";

export async function GET(req: NextRequest) {
  return auth.handler(req as unknown as Request);
}

export async function POST(req: NextRequest) {
  return auth.handler(req as unknown as Request);
}

export async function PUT(req: NextRequest) {
  return auth.handler(req as unknown as Request);
}

export async function PATCH(req: NextRequest) {
  return auth.handler(req as unknown as Request);
}

export async function DELETE(req: NextRequest) {
  return auth.handler(req as unknown as Request);
}
