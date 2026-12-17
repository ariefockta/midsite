import { afterEach, describe, expect, it, vi } from "vitest";
import { query } from "@/lib/db";
import { getTenantPlanId } from "@/lib/tenant-plan";
import { getThemeForTenant } from "@/lib/theme";
import { getTenantShippingOriginPostalCode } from "@/lib/shipping";
import { getManualPaymentSettings } from "@/lib/manual-payment";

vi.mock("@/lib/db", () => ({ query: vi.fn() }));

afterEach(() => vi.clearAllMocks());

describe("tenant theme and plan use direct PostgreSQL queries", () => {
  it("maps persisted theme settings and JSON content", async () => {
    vi.mocked(query).mockResolvedValueOnce({
      rows: [{
        template_id: "kopi", primary_color: "#112233", secondary_color: "#445566",
        logo_url: "/logo.png", content_json: { hero: { headline: "Halo" }, whatsappNumber: "0812", landingPage: { enabled: true } },
      }],
    } as never);

    await expect(getThemeForTenant("tenant-1")).resolves.toMatchObject({
      templateId: "kopi", primaryColor: "#112233", logoUrl: "/logo.png",
      content: { hero: { headline: "Halo" } }, whatsappNumber: "0812", landingPage: { enabled: true },
    });
    expect(query).toHaveBeenCalledWith(expect.stringMatching(/FROM theme_settings WHERE tenant_id = \$1/), ["tenant-1"]);
  });

  it("normalizes plan names from the newest subscription", async () => {
    vi.mocked(query).mockResolvedValueOnce({ rows: [{ plan_code: "basic" }] } as never);
    await expect(getTenantPlanId("tenant-1")).resolves.toBe("pro");
    expect(query).toHaveBeenCalledWith(expect.stringMatching(/ORDER BY created_at DESC LIMIT 1/i), ["tenant-1"]);
  });

  it("defaults to starter when no subscription exists", async () => {
    vi.mocked(query).mockResolvedValueOnce({ rows: [] } as never);
    await expect(getTenantPlanId("tenant-1")).resolves.toBe("starter");
  });

  it("reads shipping origin from the tenant theme JSON", async () => {
    vi.mocked(query).mockResolvedValueOnce({ rows: [{ content_json: { shippingOrigin: { postalCode: "12345" } } }] } as never);
    await expect(getTenantShippingOriginPostalCode("tenant-1")).resolves.toBe("12345");
    expect(query).toHaveBeenCalledWith(expect.stringMatching(/FROM theme_settings WHERE tenant_id = \$1/), ["tenant-1"]);
  });

  it("reads manual-payment configuration from the tenant theme JSON", async () => {
    vi.mocked(query).mockResolvedValueOnce({
      rows: [{ content_json: { manualPayment: { enabled: true, paymentMethods: [{ id: "bank-1", type: "bank", label: "BCA", bankName: "BCA", accountNumber: "1", accountHolder: "Store", enabled: true }] } } }],
    } as never);
    await expect(getManualPaymentSettings("tenant-1")).resolves.toMatchObject({
      paymentMethods: [{ id: "bank-1", bankName: "BCA", enabled: true }],
    });
  });
});
