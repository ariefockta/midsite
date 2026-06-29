import { readFile } from "node:fs/promises";
import path from "node:path";

const checks = [
  {
    file: "apps/admin/src/app/products/new/actions.ts",
    mustContain: [
      "getCurrentTenantContext",
      "hasMinRole(ctx.role, \"staff\")",
      "tenantId !== ctx.tenant.id",
      "getTenantQuota",
      "!quota.canAddProduct",
    ],
  },
  {
    file: "apps/admin/src/app/staff/actions.ts",
    mustContain: [
      "getCurrentTenantContext",
      "hasMinRole(ctx.role, \"admin\")",
      "tenantId !== ctx.tenant.id",
      "getTenantQuota",
      "!quota.canAddStaff",
    ],
  },
  {
    file: "apps/admin/src/app/vouchers/actions.ts",
    mustContain: [
      "getCurrentTenantContext",
      "hasMinRole(ctx.role, \"admin\")",
      "tenantId !== ctx.tenant.id",
      "getTenantQuota",
      "hasFeature(quota.planId, \"voucher\")",
      "tenant_id=eq.${encodeURIComponent(ctx.tenant.id)}",
    ],
  },
  {
    file: "apps/admin/src/app/editor/actions.ts",
    mustContain: [
      "getCurrentTenantContext",
      "hasMinRole(ctx.role, \"admin\")",
      "tenantId !== ctx.tenant.id",
      "getTenantQuota",
      "templatesForPlan(quota.planId)",
    ],
  },
  {
    file: "apps/admin/src/lib/quota.ts",
    mustContain: [
      "serviceHeaders",
      "encodeURIComponent(tenantId)",
      "canAddProduct",
      "canAddStaff",
    ],
  },
  {
    file: "apps/admin/src/app/settings/domain-actions.ts",
    mustContain: [
      "getCurrentTenantContext",
      "getTenantQuota",
      "quota.plan.features.customDomain",
      "existing.length >= quota.plan.maxDomains",
    ],
  },
];

const failures = [];
for (const check of checks) {
  const fullPath = path.resolve(check.file);
  const source = await readFile(fullPath, "utf8");
  for (const token of check.mustContain) {
    if (!source.includes(token)) {
      failures.push({ file: check.file, missing: token });
    }
  }
}

if (failures.length > 0) {
  console.error("Plan/quota guard check failed:");
  for (const failure of failures) {
    console.error(`- ${failure.file}: missing ${failure.missing}`);
  }
  process.exit(1);
}

console.log(JSON.stringify({
  ok: true,
  checkedFiles: checks.length,
  guardedAreas: [
    "product quota",
    "staff quota",
    "voucher feature",
    "template entitlement",
    "quota service auth",
    "custom domain quota",
  ],
}, null, 2));
