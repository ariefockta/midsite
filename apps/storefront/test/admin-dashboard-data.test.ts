import { afterEach, describe, expect, it, vi } from "vitest";
import {
  adminFulfillmentStats,
  adminProductCount,
  adminRecentOrders,
  adminTopProducts,
  dashboardRangeStart,
  parseDashboardRange,
} from "../../admin/src/lib/insforge-orders";

vi.mock("server-only", () => ({}));

afterEach(() => {
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
});

describe("admin dashboard date range", () => {
  it("defaults invalid and non-advanced ranges to seven days", () => {
    expect(parseDashboardRange(undefined, true)).toBe(7);
    expect(parseDashboardRange("180", true)).toBe(7);
    expect(parseDashboardRange(["30"], true)).toBe(7);
    expect(parseDashboardRange("30", false)).toBe(7);
  });

  it("accepts advanced dashboard ranges and calculates their exact start", () => {
    expect(parseDashboardRange("30", true)).toBe(30);
    expect(dashboardRangeStart(30, new Date("2026-12-14T00:00:00.000Z")))
      .toBe("2026-11-14T00:00:00.000Z");
  });
});

describe("dashboard fulfillment totals", () => {
  it("aggregates every page, beyond the old 50-order cap, within the selected period", async () => {
    const rows = Array.from({ length: 1001 }, (_, index) => ({
      id: `order-${index}`,
      status: index % 2 === 0 ? "paid" : "pending_payment",
      total_idr: 100,
    }));
    const requests: Array<{ url: string; range: string | null; prefer: string | null }> = [];
    const fetchMock = vi.fn(async (input: RequestInfo | URL, init?: RequestInit) => {
      const headers = new Headers(init?.headers);
      requests.push({ url: String(input), range: headers.get("Range"), prefer: headers.get("Prefer") });
      const from = Number(headers.get("Range")?.split("-")[0] ?? 0);
      const page = rows.slice(from, from + 300); // Simulate an upstream cap below the requested page size.
      const to = page.length ? from + page.length - 1 : "*";
      return new Response(JSON.stringify(page), {
        status: 200,
        headers: { "Content-Range": `${to === "*" ? "*" : `${from}-${to}`}/${rows.length}` },
      });
    });
    vi.stubGlobal("fetch", fetchMock);

    const stats = await adminFulfillmentStats("tenant-1", {
      since: new Date("2026-12-07T00:00:00.000Z"),
      strict: true,
    });

    expect(stats).toEqual({ total: 1001, pending: 500, paid: 501, grossIdr: 50100 });
    expect(requests.map((request) => request.range)).toEqual([
      "0-999",
      "300-1299",
      "600-1599",
      "900-1899",
    ]);
    expect(requests[0]?.prefer).toBe("count=exact");
    expect(requests.slice(1).every((request) => request.prefer === null)).toBe(true);
    expect(requests[0]?.url).toContain("created_at=gte.2026-12-07T00%3A00%3A00.000Z");
  });

  it("throws instead of presenting a failed request as zero activity", async () => {
    vi.stubGlobal("fetch", vi.fn(async () => new Response("database unavailable", { status: 503 })));

    await expect(adminFulfillmentStats("tenant-1", { strict: true }))
      .rejects.toThrow("Dashboard order data request failed (503)");
  });

  it("requires an exact PostgREST count before treating a short page as complete", async () => {
    vi.stubGlobal("fetch", vi.fn(async () => new Response(JSON.stringify([
      { status: "paid", total_idr: 100 },
    ]), { status: 200, headers: { "Content-Range": "0-0/*" } })));

    await expect(adminFulfillmentStats("tenant-1", { strict: true }))
      .rejects.toThrow("Dashboard order data response has no exact total");
  });

  it("rejects an invalid paid order amount instead of silently summing it as zero", async () => {
    vi.stubGlobal("fetch", vi.fn(async () => new Response(JSON.stringify([
      { status: "paid", total_idr: "not-a-number" },
    ]), { status: 200, headers: { "Content-Range": "0-0/1" } })));

    await expect(adminFulfillmentStats("tenant-1", { strict: true }))
      .rejects.toThrow("Dashboard order data contains an invalid total");
  });

  it("filters recent orders by the selected period and surfaces request failures", async () => {
    const fetchMock = vi.fn()
      .mockResolvedValueOnce(new Response("[]", { status: 200 }))
      .mockResolvedValueOnce(new Response("unavailable", { status: 503 }));
    vi.stubGlobal("fetch", fetchMock);
    const since = new Date("2026-12-07T00:00:00.000Z");

    await expect(adminRecentOrders("tenant-1", 5, { since, strict: true })).resolves.toEqual([]);
    expect(String(fetchMock.mock.calls[0]?.[0])).toContain("created_at=gte.2026-12-07T00%3A00%3A00.000Z");
    await expect(adminRecentOrders("tenant-1", 5, { strict: true }))
      .rejects.toThrow("Dashboard recent orders request failed (503)");
  });

  it("surfaces product count and top-product failures in strict dashboard mode", async () => {
    vi.stubGlobal("fetch", vi.fn()
      .mockResolvedValueOnce(new Response("unavailable", { status: 503 }))
      .mockResolvedValueOnce(new Response("unavailable", { status: 503 })));

    await expect(adminProductCount("tenant-1", { strict: true }))
      .rejects.toThrow("Dashboard product count request failed (503)");
    await expect(adminTopProducts("tenant-1", 5, { strict: true }))
      .rejects.toThrow("Dashboard top products request failed (503)");
  });

  it("does not treat a partial product page as the exact inventory total", async () => {
    vi.stubGlobal("fetch", vi.fn(async () => new Response(JSON.stringify([{ id: "p1" }]), { status: 200 })));

    await expect(adminProductCount("tenant-1", { strict: true }))
      .rejects.toThrow("Dashboard product count response has no exact total");
  });
});
