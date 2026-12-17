import { describe, expect, it, vi } from "vitest";
import { createTenantWorkspace } from "../../admin/src/lib/tenant-onboarding";

const baseInput = {
  subdomain: "toko",
  name: "Toko",
  storeType: "ecommerce" as const,
  userId: "user-1",
  ownerName: "Owner",
  email: "owner@example.com",
  phone: "+628123456789",
  planCode: "starter",
  subscriptionStatus: "active" as const,
  templateId: "lentera",
  primaryColor: "#00535b",
  secondaryColor: "#8e4e14",
  contentJson: { tenantMode: "ecommerce" },
};

function runWithClient(client: { query: ReturnType<typeof vi.fn> }) {
  return async (work: (client: never) => Promise<unknown>) => work(client as never);
}

describe("tenant onboarding transaction", () => {
  it("creates tenant, owner membership, subscription, and settings through one transaction", async () => {
    const client = { query: vi.fn() };
    client.query
      .mockResolvedValueOnce({ rows: [{ id: "tenant-1", subdomain: "toko" }] })
      .mockResolvedValueOnce({ rows: [{ id: "membership-1" }] })
      .mockResolvedValueOnce({ rows: [{ id: "subscription-1" }] })
      .mockResolvedValueOnce({ rows: [{ id: "theme-1" }] });

    const result = await createTenantWorkspace(baseInput, runWithClient(client) as never);

    expect(result).toEqual({ tenantId: "tenant-1", subdomain: "toko", subscriptionId: "subscription-1" });
    expect(client.query).toHaveBeenCalledTimes(4);
    expect(client.query.mock.calls[0]?.[0]).toMatch(/INSERT INTO tenant/i);
    expect(client.query.mock.calls[1]?.[0]).toMatch(/INSERT INTO user_membership/i);
    expect(client.query.mock.calls[2]?.[0]).toMatch(/INSERT INTO subscription/i);
    expect(client.query.mock.calls[3]?.[0]).toMatch(/INSERT INTO theme_settings/i);
    expect(client.query.mock.calls[3]?.[1]).toContain(JSON.stringify(baseInput.contentJson));
  });

  it("bubbles database insert errors to the transaction runner", async () => {
    const client = { query: vi.fn().mockRejectedValue(new Error("duplicate subdomain")) };
    await expect(createTenantWorkspace(baseInput, runWithClient(client) as never))
      .rejects.toThrow("duplicate subdomain");
  });
});
