// Health check endpoint for monitoring/load balancer
import { NextResponse } from "next/server";

const POSTGREST_URL = process.env.POSTGREST_URL ?? "http://localhost:5430";

export async function GET() {
  const checks: Record<string, string> = { app: "ok" };

  try {
    const res = await fetch(`${POSTGREST_URL}/`, { signal: AbortSignal.timeout(3000) });
    checks.db = res.ok ? "ok" : "error";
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
