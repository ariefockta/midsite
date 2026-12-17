import { afterEach, describe, expect, it, vi } from "vitest";
import { query } from "@/lib/db";
import {
  fetchTenantByCustomHost,
  fetchTenantBySubdomain,
  listActiveVouchers,
  listPublishedProducts,
} from "@/lib/db";

vi.mock("@/lib/db", () => ({ query: vi.fn() }));

afterEach(() => vi.clearAllMocks());

describe("tenant lookups use the app PostgreSQL layer", () => {
  it("looks up a subdomain with a bound parameter and normalizes store type", async () => {
    vi.mocked(query).mockResolvedValueOnce({
      rows: [{ id: "t-1", subdomain: "demo", name: "Demo", store_type: "dropship" }],
    } as never);

    await expect(fetchTenantBySubdomain("demo")).resolves.toEqual({
      id: "t-1", subdomain: "demo", name: "Demo", store_type: "dropship",
    });
    expect(query).toHaveBeenCalledWith(expect.stringMatching(/FROM tenant/i), ["demo"]);
  });

  it("looks up only active custom domains with a bound hostname", async () => {
    vi.mocked(query).mockResolvedValueOnce({
      rows: [{ id: "t-2", subdomain: "shop", name: "Shop", store_type: "ecommerce" }],
    } as never);

    await expect(fetchTenantByCustomHost("shop.example.com")).resolves.toMatchObject({ id: "t-2" });
    expect(query).toHaveBeenCalledWith(
      expect.stringMatching(/custom_domain[\s\S]*status\s*=\s*'active'/i),
      ["shop.example.com"],
    );
  });

  it("loads only current vouchers with remaining usage from PostgreSQL", async () => {
    vi.mocked(query).mockResolvedValueOnce({
      rows: [{ code: "SAVE", discount_type: "percent", discount_value: 10, min_purchase_idr: 0, max_discount_idr: null }],
    } as never);

    await expect(listActiveVouchers("tenant-1")).resolves.toEqual([
      { code: "SAVE", discount_type: "percent", discount_value: 10, min_purchase_idr: 0, max_discount_idr: null },
    ]);
    expect(query).toHaveBeenCalledWith(
      expect.stringMatching(/FROM voucher[\s\S]*starts_at <= \$2[\s\S]*ends_at >= \$2[\s\S]*usage_count < usage_limit/i),
      ["tenant-1", expect.any(Date)],
    );
  });

  it("loads published catalog and SQL-aggregated sales/review statistics", async () => {
    vi.mocked(query)
      .mockResolvedValueOnce({
        rows: [{
          id: "p-1", slug: "mug", title: "Mug", description: "", category: null,
          product_image: [{ public_url: "/uploads/mug.jpg", order_index: 0 }],
          size_guide_enabled: false, size_guide_json: [],
          variant: [{
            id: "v-1", sku: "MUG-1", title: "Default", price_idr: 25000,
            compare_at_price: null, image_url: null, weight_gram: 200,
            length_cm: 10, width_cm: 10, height_cm: 10,
          }],
        }],
      } as never)
      .mockResolvedValueOnce({ rows: [{ variant_id: "v-1", quantity: 4 }] } as never)
      .mockResolvedValueOnce({ rows: [{ product_id: "p-1", average: "4.5", count: 2 }] } as never);

    const products = await listPublishedProducts("tenant-1");
    expect(products[0]).toMatchObject({
      id: "p-1", imageUrl: "http://localhost:4801/uploads/mug.jpg", soldCount: 4, ratingAverage: 4.5, ratingCount: 2,
    });
    expect(query).toHaveBeenCalledTimes(3);
    expect(query).toHaveBeenCalledWith(expect.stringMatching(/p\.tenant_id = \$1 AND p\.status = 'published'/), ["tenant-1"]);
    expect(query).toHaveBeenCalledWith(expect.stringMatching(/AVG\(rating\)/), ["tenant-1"]);
  });
});
