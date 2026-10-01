// Defense-in-depth test for the storefront order data layer.
//
// fetchOrderById fetches with the service key (bypasses RLS), so it MUST scope
// its PostgREST query to the caller-supplied tenant. This test mocks the global
// fetch and asserts the request URL carries both the id filter AND the
// tenant_id filter, so a future caller cannot read another tenant's order by id.

import { afterEach, describe, expect, it, vi } from "vitest";
import { fetchOrderById } from "@/lib/orders";

function mockFetchOnce(rows: unknown[]) {
  const spy = vi.fn(async () =>
    new Response(JSON.stringify(rows), {
      status: 200,
      headers: { "Content-Type": "application/json" },
    }),
  );
  vi.stubGlobal("fetch", spy);
  return spy;
}

afterEach(() => {
  vi.unstubAllGlobals();
});

describe("fetchOrderById: tenant scoping", () => {
  it("includes both the id and tenant_id filters in the query URL", async () => {
    const spy = mockFetchOnce([{ id: "order-1", tenant_id: "tenant-A" }]);

    await fetchOrderById("order-1", "tenant-A");

    expect(spy).toHaveBeenCalledTimes(1);
    const url = String(spy.mock.calls[0][0]);
    expect(url).toContain("id=eq.order-1");
    expect(url).toContain("tenant_id=eq.tenant-A");
  });

  it("URL-encodes the tenant id into the filter", async () => {
    const spy = mockFetchOnce([]);

    await fetchOrderById("order-1", "tenant/with space");

    const url = String(spy.mock.calls[0][0]);
    expect(url).toContain(`tenant_id=eq.${encodeURIComponent("tenant/with space")}`);
  });

  it("returns null when no row matches the tenant-scoped query", async () => {
    mockFetchOnce([]);

    const result = await fetchOrderById("order-1", "tenant-B");

    expect(result).toBeNull();
  });
});
