import { afterEach, describe, expect, it, vi } from "vitest";
import { query } from "@/lib/db";
import { resolveCartItems } from "@/lib/cart-pricing";

vi.mock("@/lib/db", () => ({ query: vi.fn() }));

afterEach(() => vi.clearAllMocks());

describe("resolveCartItems uses the app database layer", () => {
  it("loads only requested published variants within the requested tenant", async () => {
    vi.mocked(query).mockResolvedValueOnce({
      rows: [{
        id: "v-1", sku: "MUG-1", title: "Default", price_idr: 25000,
        image_url: null, weight_gram: 200, length_cm: 10, width_cm: 10, height_cm: 10,
        product: {
          title: "Mug", slug: "mug", status: "published",
          product_image: [{ public_url: "/uploads/mug.jpg", order_index: 0 }],
        },
      }],
    } as never);

    const result = await resolveCartItems("tenant-1", {
      tenantId: "tenant-1",
      items: [{
        variantId: "v-1", productSlug: "mug", productTitle: "Mug", variantTitle: "Default",
        sku: "MUG-1", quantity: 2, unitPriceIdr: 1,
      }],
    });

    expect(result).toEqual([expect.objectContaining({
      variantId: "v-1", productTitle: "Mug", unitPriceIdr: 25000,
      imageUrl: "http://localhost:4801/uploads/mug.jpg", quantity: 2,
    })]);
    expect(query).toHaveBeenCalledWith(
      expect.stringMatching(/v\.tenant_id = \$1[\s\S]*v\.id = ANY\(\$2::uuid\[\]\)/),
      ["tenant-1", ["v-1"]],
    );
  });

  it("returns an empty list without querying for an empty cart", async () => {
    await expect(resolveCartItems("tenant-1", { tenantId: "tenant-1", items: [] })).resolves.toEqual([]);
    expect(query).not.toHaveBeenCalled();
  });
});
