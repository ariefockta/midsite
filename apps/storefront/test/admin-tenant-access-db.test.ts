import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { query } from "@midsite/database";
import { getUserTenantMembership, listUserTenants } from "../../admin/src/lib/tenant-access";

vi.mock("@midsite/database", () => ({ query: vi.fn() }));

beforeEach(() => vi.mocked(query).mockReset());
afterEach(() => vi.restoreAllMocks());

describe("admin tenant access via PostgreSQL", () => {
  it("lists only the user’s active memberships and prioritizes the selected tenant", async () => {
    vi.mocked(query).mockResolvedValueOnce({ rows: [
      { id: "tenant-old", subdomain: "old", name: "Old", created_at: "2025-01-01" },
      { id: "tenant-current", subdomain: "current", name: "Current", created_at: "2024-01-01" },
    ] } as never);

    await expect(listUserTenants("user-1", "tenant-current")).resolves.toEqual([
      { id: "tenant-current", subdomain: "current", name: "Current" },
      { id: "tenant-old", subdomain: "old", name: "Old" },
    ]);
    expect(query).toHaveBeenCalledWith(
      expect.stringMatching(/JOIN tenant/i),
      ["user-1"],
    );
  });

  it("loads the active membership role only for the requested user and tenant", async () => {
    vi.mocked(query).mockResolvedValueOnce({
      rows: [{ role: "admin", display_name: "Store Admin", email: "admin@example.com" }],
    } as never);
    await expect(getUserTenantMembership("user-1", "tenant-1")).resolves.toEqual({
      role: "admin", display_name: "Store Admin", email: "admin@example.com",
    });
    expect(query).toHaveBeenCalledWith(
      expect.stringMatching(/user_id = \$1 AND tenant_id = \$2 AND status = 'active'/i),
      ["user-1", "tenant-1"],
    );
  });
});
