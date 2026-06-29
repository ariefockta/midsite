import { createHmac, randomUUID } from "node:crypto";
import { existsSync, readFileSync } from "node:fs";
import { resolve } from "node:path";

function readEnv(path) {
  if (!existsSync(path)) return {};
  return Object.fromEntries(
    readFileSync(path, "utf8")
      .split(/\r?\n/)
      .map((line) => line.trim())
      .filter((line) => line && !line.startsWith("#") && line.includes("="))
      .map((line) => {
        const index = line.indexOf("=");
        return [line.slice(0, index), line.slice(index + 1)];
      }),
  );
}

const rootEnv = readEnv(resolve(".env"));
const adminEnv = { ...rootEnv, ...readEnv(resolve("apps/admin/.env")) };
const postgrest = adminEnv.POSTGREST_URL || "http://localhost:5430";
const serviceKey = adminEnv.INSFORGE_SERVICE_KEY || rootEnv.INSFORGE_SERVICE_KEY;
const adminBase = "http://localhost:3001";

if (!serviceKey) throw new Error("INSFORGE_SERVICE_KEY lokal wajib tersedia");

const serviceHeaders = {
  Authorization: `Bearer ${serviceKey}`,
  "Content-Type": "application/json",
};

function assert(condition, message) {
  if (!condition) throw new Error(message);
}

async function db(path, options = {}) {
  const response = await fetch(`${postgrest}${path}`, {
    ...options,
    headers: { ...serviceHeaders, ...(options.headers || {}) },
  });
  const text = await response.text();
  if (!response.ok) throw new Error(`${options.method || "GET"} ${path}: ${response.status} ${text}`);
  return text ? JSON.parse(text) : null;
}

function signedCookie(user) {
  const secret = adminEnv.ADMIN_SESSION_SECRET || adminEnv.SA_SESSION_SECRET || "local-development-admin-secret-change-me";
  const payload = Buffer.from(JSON.stringify(user)).toString("base64url");
  const signature = createHmac("sha256", secret).update(payload).digest("base64url");
  return `midsite_admin_user=${payload}.${signature}`;
}

const suffix = Date.now().toString(36);
const created = {
  tenantIds: [],
  productIds: [],
  variantIds: [],
  orderIds: [],
  orderItemIds: [],
  membershipIds: [],
};

try {
  const actionSource = readFileSync(resolve("apps/admin/src/app/orders/[id]/actions.ts"), "utf8");
  assert(actionSource.includes('import { transition } from "@midsite/domain"'), "Admin order action belum memakai domain state machine");
  assert(actionSource.includes("if (result.kind !== \"ok\"") && actionSource.includes("return;"), "Admin order action belum menolak transisi invalid");
  assert(actionSource.includes("STATUS_TO_EVENT"), "Admin order action belum memetakan status ke event state machine");

  const labelSource = readFileSync(resolve("apps/admin/src/app/orders/[id]/label/page.tsx"), "utf8");
  assert(labelSource.includes("fetchAdminOrderById"), "Label page belum memakai scoped admin order fetch");
  assert(labelSource.includes("PrintButton"), "Label page belum menyediakan print button");

  const [tenantA] = await db("/tenant", {
    method: "POST",
    headers: { Prefer: "return=representation" },
    body: JSON.stringify({ subdomain: `label-a-${suffix}`, name: "Label Tenant A" }),
  });
  const [tenantB] = await db("/tenant", {
    method: "POST",
    headers: { Prefer: "return=representation" },
    body: JSON.stringify({ subdomain: `label-b-${suffix}`, name: "Label Tenant B" }),
  });
  created.tenantIds.push(tenantA.id, tenantB.id);

  const userA = { id: randomUUID(), email: `label-a-${suffix}@example.test` };
  const userB = { id: randomUUID(), email: `label-b-${suffix}@example.test` };
  for (const [tenant, user, displayName] of [[tenantA, userA, "Admin A"], [tenantB, userB, "Admin B"]]) {
    const [membership] = await db("/user_membership", {
      method: "POST",
      headers: { Prefer: "return=representation" },
      body: JSON.stringify({
        tenant_id: tenant.id,
        user_id: user.id,
        role: "staff",
        status: "active",
        display_name: displayName,
        email: user.email,
      }),
    });
    created.membershipIds.push(membership.id);
  }

  const [product] = await db("/product", {
    method: "POST",
    headers: { Prefer: "return=representation" },
    body: JSON.stringify({
      tenant_id: tenantA.id,
      slug: `label-product-${suffix}`,
      title: "Kaos Label UAT",
      description: "Label product",
      status: "published",
      published_at: new Date().toISOString(),
    }),
  });
  created.productIds.push(product.id);

  const [variant] = await db("/variant", {
    method: "POST",
    headers: { Prefer: "return=representation" },
    body: JSON.stringify({
      tenant_id: tenantA.id,
      product_id: product.id,
      sku: `LBL-${suffix}`,
      title: "Size L",
      price_idr: 12000,
      weight_gram: 500,
      length_cm: 20,
      width_cm: 15,
      height_cm: 5,
    }),
  });
  created.variantIds.push(variant.id);

  const [order] = await db("/order", {
    method: "POST",
    headers: { Prefer: "return=representation" },
    body: JSON.stringify({
      tenant_id: tenantA.id,
      customer_email: `buyer-${suffix}@example.test`,
      customer_name: "Pembeli Label",
      customer_phone: "081234567890",
      shipping_address: "Jl. Label No. 1",
      shipping_province: "DKI Jakarta",
      shipping_city: "Jakarta Selatan",
      shipping_district: "Kebayoran Baru",
      shipping_village: "Senayan",
      shipping_postal_code: "12190",
      shipping_courier: "jne",
      shipping_service: "REG",
      status: "packed",
      subtotal_idr: 24000,
      shipping_cost_idr: 10000,
      total_idr: 34000,
      idempotency_key: `label-${suffix}`,
    }),
  });
  created.orderIds.push(order.id);

  const [item] = await db("/order_item", {
    method: "POST",
    headers: { Prefer: "return=representation" },
    body: JSON.stringify({
      tenant_id: tenantA.id,
      order_id: order.id,
      variant_id: variant.id,
      sku: variant.sku,
      product_title: product.title,
      variant_title: variant.title,
      quantity: 2,
      unit_price_idr: 12000,
    }),
  });
  created.orderItemIds.push(item.id);

  const ownLabel = await fetch(`${adminBase}/orders/${order.id}/label`, {
    headers: { Cookie: signedCookie(userA) },
    redirect: "manual",
  });
  assert(ownLabel.status === 200, `Tenant pemilik harus bisa membuka label: ${ownLabel.status}`);
  const ownLabelHtml = await ownLabel.text();
  assert(ownLabelHtml.includes("Pembeli Label"), "Label tidak memuat nama penerima");
  assert(ownLabelHtml.includes("081234567890"), "Label tidak memuat telepon penerima");
  assert(ownLabelHtml.includes("jne - REG"), "Label tidak memuat kurir/service");
  assert(ownLabelHtml.includes("Kaos Label UAT"), "Label tidak memuat item paket");
  assert(ownLabelHtml.includes("Midsite Shipping Label"), "Label tidak memuat judul shipping label");

  const crossTenantLabel = await fetch(`${adminBase}/orders/${order.id}/label`, {
    headers: { Cookie: signedCookie(userB) },
    redirect: "manual",
  });
  assert(crossTenantLabel.status === 404, `Tenant lain tidak boleh membuka label: ${crossTenantLabel.status}`);

  console.log(JSON.stringify({
    ok: true,
    stateMachineGuard: true,
    label: {
      ownerStatus: ownLabel.status,
      crossTenantStatus: crossTenantLabel.status,
      hasRecipient: true,
      hasCourier: true,
      hasItems: true,
      hasPrintButton: true,
    },
  }, null, 2));
} finally {
  for (const id of created.orderItemIds) await db(`/order_item?id=eq.${id}`, { method: "DELETE" }).catch(() => {});
  for (const id of created.orderIds) await db(`/order?id=eq.${id}`, { method: "DELETE" }).catch(() => {});
  for (const id of created.variantIds) await db(`/variant?id=eq.${id}`, { method: "DELETE" }).catch(() => {});
  for (const id of created.productIds) await db(`/product?id=eq.${id}`, { method: "DELETE" }).catch(() => {});
  for (const id of created.membershipIds) await db(`/user_membership?id=eq.${id}`, { method: "DELETE" }).catch(() => {});
  for (const id of created.tenantIds) await db(`/tenant?id=eq.${id}`, { method: "DELETE" }).catch(() => {});
}
