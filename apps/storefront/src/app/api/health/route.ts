// Health check endpoint for monitoring/load balancer
import { NextResponse } from "next/server";
import { query } from "@/lib/db";

export async function GET() {
  const checks: Record<string, string> = { app: "ok" };

  try {
    await query("SELECT 1 AS ok");
    checks.db = "ok";
  } catch {
    checks.db = "unreachable";
  }

  const allOk = Object.values(checks).every((v) => v === "ok");

  return NextResponse.json(
    {
      status: allOk ? "healthy" : "degraded",
      checks,
      timestamp: new Date().toISOString(),
      release: process.env.APP_RELEASE ?? "development",
    },
    {
      status: allOk ? 200 : 503,
      headers: { "Cache-Control": "no-store, max-age=0" },
    },
  );
}
