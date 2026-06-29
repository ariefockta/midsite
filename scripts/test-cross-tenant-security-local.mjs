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
const storefrontEnv = { ...rootEnv, ...readEnv(resolve("apps/storefront/.env")) };

const postgrest = adminEnv.POSTGREST_URL || "http://localhost:5430";
const serviceKey = adminEnv.INSFORGE_SERVICE_KEY || storefrontEnv.INSFORGE_SERVICE_KEY;
const adminBase = "http://localhost:3001";
const storefrontBase = "http://demo.localhost:3000";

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

function signedCookie(name, value, secret) {
  const payload = Buffer.from(value).toString("base64url");
  const signature = createHmac("sha256", secret).update(payload).digest("base64url");
  return `${name}=${payload}.${signature}`;
}

function adminCookie(user) {
  const secret = adminEnv.ADMIN_SESSION_SECRET || adminEnv.SA_SESSION_SECRET || "local-development-admin-secret-change-me";
  return signedCookie("midsite_admin_user", JSON.stringify(user), secret);
}

function customerCookie(customer) {
  const secret = storefrontEnv.CUSTOMER_SESSION_SECRET
    || storefrontEnv.SA_SESSION_SECRET
    || "local-development-customer-secret-change-me";
  return signedCookie("storefront_customer", JSON.stringify(customer), secret);
}

async function jsonRequest(url, options = {}) {
  const response = await fetch(url, {
    ...options,
    headers: {
      "Content-Type": "application/json",
      ...(options.headers || {}),
    },
    redirect: "manual",
  });
  const text = await response.text();
  let json = null;
  try {
    json = text ? JSON.parse(text) : null;
  } catch {
    json = text;
  }
  return { response, json, text };
}

const suffix = Date.now().toString(36);
const created = {
  tenantIds: [],
  productIds: [],
  variantIds: [],
  imageIds: [],
  orderIds: [],
  orderItemIds: [],
  conversationIds: [],
  messageIds: [],
  customerIds: [],
  membershipIds: [],
  subscriptionIds: [],
};

let tenantA;
let tenantB;
let productB;

try {
  [tenantA] = await db("/tenant", {
    method: "POST",
    headers: { Prefer: "return=representation" },
    body: JSON.stringify({ subdomain: `uata-${suffix}`, name: "UAT Tenant A" }),
  });
  [tenantB] = await db("/tenant", {
    method: "POST",
    headers: { Prefer: "return=representation" },
    body: JSON.stringify({ subdomain: `uatb-${suffix}`, name: "UAT Tenant B" }),
  });
  created.tenantIds.push(tenantA.id, tenantB.id);

  for (const tenant of [tenantA, tenantB]) {
    const [subscription] = await db("/subscription", {
      method: "POST",
      headers: { Prefer: "return=representation" },
      body: JSON.stringify({
        tenant_id: tenant.id,
        plan_code: "pro",
        status: "active",
        current_period_start: new Date().toISOString().slice(0, 10),
        current_period_end: new Date(Date.now() + 30 * 864e5).toISOString().slice(0, 10),
      }),
    });
    created.subscriptionIds.push(subscription.id);
  }

  const adminUserA = { id: randomUUID(), email: `admin-a-${suffix}@example.test` };
  const [membershipA] = await db("/user_membership", {
    method: "POST",
    headers: { Prefer: "return=representation" },
    body: JSON.stringify({
      tenant_id: tenantA.id,
      user_id: adminUserA.id,
      role: "staff",
      status: "active",
      display_name: "Admin Tenant A",
      email: adminUserA.email,
      phone: "081111111111",
    }),
  });
  created.membershipIds.push(membershipA.id);
  const cookieA = adminCookie(adminUserA);

  [productB] = await db("/product", {
    method: "POST",
    headers: { Prefer: "return=representation" },
    body: JSON.stringify({
      tenant_id: tenantB.id,
      slug: `private-b-${suffix}`,
      title: "Private Tenant B",
      description: "Draft tenant B",
      status: "draft",
    }),
  });
  created.productIds.push(productB.id);
  const [variantB] = await db("/variant", {
    method: "POST",
    headers: { Prefer: "return=representation" },
    body: JSON.stringify({
      tenant_id: tenantB.id,
      product_id: productB.id,
      sku: `B-${suffix}`,
      title: "Default",
      price_idr: 10000,
      weight_gram: 1000,
      length_cm: 10,
      width_cm: 10,
      height_cm: 10,
    }),
  });
  created.variantIds.push(variantB.id);

  const patchProductB = await jsonRequest(`${adminBase}/api/products`, {
    method: "POST",
    headers: { Cookie: cookieA },
    body: JSON.stringify({
      action: "patch_product",
      product_id: productB.id,
      title: "PWNED BY TENANT A",
    }),
  });
  assert([403, 404].includes(patchProductB.response.status), `Tenant A tidak boleh patch product tenant B: ${patchProductB.response.status}`);
  const [productBAfterPatch] = await db(`/product?id=eq.${productB.id}&select=title,status`);
  assert(productBAfterPatch.title === "Private Tenant B", "Product tenant B berubah oleh tenant A");

  const addVariantB = await jsonRequest(`${adminBase}/api/products`, {
    method: "POST",
    headers: { Cookie: cookieA },
    body: JSON.stringify({
      action: "add_variant",
      tenant_id: tenantB.id,
      product_id: productB.id,
      sku: `B-X-${suffix}`,
      title: "Cross Tenant Variant",
      price_idr: 99999,
    }),
  });
  assert([403, 404].includes(addVariantB.response.status), `Tenant A tidak boleh add variant tenant B: ${addVariantB.response.status}`);

  const addImageB = await jsonRequest(`${adminBase}/api/products`, {
    method: "POST",
    headers: { Cookie: cookieA },
    body: JSON.stringify({
      action: "add_image",
      tenant_id: tenantB.id,
      product_id: productB.id,
      bucket: "uat",
      object_path: `cross-${suffix}.png`,
      public_url: "https://example.test/cross.png",
      alt_text: "cross",
    }),
  });
  assert([403, 404].includes(addImageB.response.status), `Tenant A tidak boleh add image tenant B: ${addImageB.response.status}`);

  const [orderB] = await db("/order", {
    method: "POST",
    headers: { Prefer: "return=representation" },
    body: JSON.stringify({
      tenant_id: tenantB.id,
      customer_email: `customer-b-${suffix}@example.test`,
      customer_name: "Customer B",
      customer_phone: "082222222222",
      status: "paid",
      subtotal_idr: 10000,
      shipping_cost_idr: 0,
      total_idr: 10000,
      idempotency_key: `order-b-${suffix}`,
    }),
  });
  created.orderIds.push(orderB.id);
  const exportB = await fetch(`${adminBase}/api/orders/export?tenant_id=${tenantB.id}`, {
    headers: { Cookie: cookieA },
    redirect: "manual",
  });
  assert(exportB.status === 403, `Tenant A tidak boleh export order tenant B: ${exportB.status}`);

  const [orderA] = await db("/order", {
    method: "POST",
    headers: { Prefer: "return=representation" },
    body: JSON.stringify({
      tenant_id: tenantA.id,
      customer_email: `customer-a-${suffix}@example.test`,
      customer_name: "Customer A",
      customer_phone: "081111111111",
      status: "paid",
      subtotal_idr: 10000,
      shipping_cost_idr: 0,
      total_idr: 10000,
      idempotency_key: `order-a-${suffix}`,
    }),
  });
  created.orderIds.push(orderA.id);
  const exportA = await fetch(`${adminBase}/api/orders/export?tenant_id=${tenantA.id}`, {
    headers: { Cookie: cookieA },
    redirect: "manual",
  });
  assert(exportA.status === 200, `Tenant A harus bisa export order sendiri: ${exportA.status}`);
  const exportAText = await exportA.text();
  assert(exportAText.includes(orderA.id), "Export tenant A tidak memuat order tenant A");
  assert(!exportAText.includes(orderB.id), "Export tenant A bocor order tenant B");

  const [conversationB] = await db("/chat_conversation", {
    method: "POST",
    headers: { Prefer: "return=representation" },
    body: JSON.stringify({
      tenant_id: tenantB.id,
      customer_name: "Customer B",
      customer_email: `customer-b-${suffix}@example.test`,
      status: "open",
    }),
  });
  created.conversationIds.push(conversationB.id);
  const chatBList = await fetch(`${adminBase}/api/chats?tenant_id=${tenantB.id}`, {
    headers: { Cookie: cookieA },
    redirect: "manual",
  });
  assert(chatBList.status === 403, `Tenant A tidak boleh list chat tenant B: ${chatBList.status}`);
  const chatBDetail = await fetch(`${adminBase}/api/chats/${conversationB.id}?tenant_id=${tenantB.id}`, {
    headers: { Cookie: cookieA },
    redirect: "manual",
  });
  assert(chatBDetail.status === 403, `Tenant A tidak boleh read chat tenant B: ${chatBDetail.status}`);

  const [customerB] = await db("/customer", {
    method: "POST",
    headers: { Prefer: "return=representation" },
    body: JSON.stringify({
      tenant_id: tenantB.id,
      email: `customer-b-${suffix}@example.test`,
      password_hash: "test",
      name: "Customer B",
      phone: "082222222222",
    }),
  });
  created.customerIds.push(customerB.id);
  const cookieCustomerB = customerCookie({
    id: customerB.id,
    email: customerB.email,
    name: customerB.name,
    tenantId: tenantB.id,
  });
  const invoiceAWithCustomerB = await fetch(`${storefrontBase}/api/account/orders/${orderA.id}/invoice`, {
    headers: { Cookie: cookieCustomerB },
    redirect: "manual",
  });
  assert(invoiceAWithCustomerB.status === 404, `Customer tenant B tidak boleh invoice tenant A: ${invoiceAWithCustomerB.status}`);

  console.log(JSON.stringify({
    ok: true,
    adminTenantAAgainstTenantB: {
      patchProduct: patchProductB.response.status,
      addVariant: addVariantB.response.status,
      addImage: addImageB.response.status,
      exportOrders: exportB.status,
      listChat: chatBList.status,
      readChat: chatBDetail.status,
    },
    adminTenantAOwnExport: exportA.status,
    customerTenantBAgainstTenantAInvoice: invoiceAWithCustomerB.status,
    productBUnchanged: true,
  }, null, 2));
} finally {
  for (const id of created.messageIds) await db(`/chat_message?id=eq.${id}`, { method: "DELETE" }).catch(() => {});
  for (const id of created.conversationIds) {
    await db(`/chat_message?conversation_id=eq.${id}`, { method: "DELETE" }).catch(() => {});
    await db(`/chat_conversation?id=eq.${id}`, { method: "DELETE" }).catch(() => {});
  }
  for (const id of created.orderItemIds) await db(`/order_item?id=eq.${id}`, { method: "DELETE" }).catch(() => {});
  for (const id of created.orderIds) await db(`/order?id=eq.${id}`, { method: "DELETE" }).catch(() => {});
  for (const id of created.imageIds) await db(`/product_image?id=eq.${id}`, { method: "DELETE" }).catch(() => {});
  for (const id of created.variantIds) await db(`/variant?id=eq.${id}`, { method: "DELETE" }).catch(() => {});
  for (const id of created.productIds) await db(`/product?id=eq.${id}`, { method: "DELETE" }).catch(() => {});
  for (const id of created.customerIds) await db(`/customer?id=eq.${id}`, { method: "DELETE" }).catch(() => {});
  for (const id of created.membershipIds) await db(`/user_membership?id=eq.${id}`, { method: "DELETE" }).catch(() => {});
  for (const id of created.subscriptionIds) await db(`/subscription?id=eq.${id}`, { method: "DELETE" }).catch(() => {});
  for (const id of created.tenantIds) await db(`/tenant?id=eq.${id}`, { method: "DELETE" }).catch(() => {});
}
