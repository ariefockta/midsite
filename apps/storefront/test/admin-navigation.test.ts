import { describe, expect, it } from "vitest";
import { ADMIN_NAV_GROUPS, ADMIN_NAV_ITEMS } from "../../admin/src/lib/admin-navigation";

describe("admin navigation groups", () => {
  it("groups each sidebar destination exactly once under a translated section", () => {
    const groupedHrefs = ADMIN_NAV_GROUPS.flatMap((group) => group.items.map((item) => item.href));
    expect(groupedHrefs.toSorted()).toEqual(ADMIN_NAV_ITEMS.map((item) => item.href).toSorted());
    expect(ADMIN_NAV_ITEMS).toHaveLength(14);
    expect(new Set(groupedHrefs).size).toBe(14);
    expect(ADMIN_NAV_GROUPS.every((group) => group.items.length > 0 && group.labelKey.startsWith("nav.group."))).toBe(true);
  });
});
