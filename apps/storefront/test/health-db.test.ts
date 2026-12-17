import { afterEach, describe, expect, it, vi } from "vitest";
import { query } from "@/lib/db";
import { GET } from "@/app/api/health/route";

vi.mock("@/lib/db", () => ({ query: vi.fn() }));

afterEach(() => vi.clearAllMocks());

describe("database health endpoint", () => {
  it("reports healthy when PostgreSQL responds", async () => {
    vi.mocked(query).mockResolvedValueOnce({ rows: [{ ok: 1 }] } as never);
    const response = await GET();
    expect(response.status).toBe(200);
    await expect(response.json()).resolves.toMatchObject({ status: "healthy", checks: { app: "ok", db: "ok" } });
    expect(query).toHaveBeenCalledWith("SELECT 1 AS ok");
  });

  it("reports degraded when PostgreSQL is unavailable", async () => {
    vi.mocked(query).mockRejectedValueOnce(new Error("database unavailable"));
    const response = await GET();
    expect(response.status).toBe(503);
    await expect(response.json()).resolves.toMatchObject({ status: "degraded", checks: { app: "ok", db: "unreachable" } });
  });
});
