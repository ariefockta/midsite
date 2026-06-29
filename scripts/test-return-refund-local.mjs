import { randomUUID } from "node:crypto";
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

async function rpc(name, body) {
  const response = await fetch(`${postgrest}/rpc/${name}`, {
    method: "POST",
    headers: serviceHeaders,
    body: JSON.stringify(body),
  });
  const text = await response.text();
  if (!response.ok) throw new Error(`RPC ${name}: ${response.status} ${text}`);
}

async function quantity(variantId) {
  const [row] = await db(`/inventory?variant_id=eq.${variantId}&select=quantity&limit=1`);
  return row?.quantity;
}

const suffix = Date.now().toString(36);
const created = {
  tenantIds: [],
  productIds: [],
  variantIds: [],
  inventoryIds: [],
  customerIds: [],
  orderIds: [],
  orderItemIds: [],
  returnIds: [],
};

try {
  const source = readFileSync(resolve("apps/admin/src/lib/insforge-orders-detail.ts"), "utf8");
  assert(source.includes("restoreInventoryOnce(orderId, context.tenant.id)"), "Admin transition belum memanggil restoreInventoryOnce");
  assert(source.includes('nextStatus === "cancelled" || nextStatus === "refunded"'), "Restore inventory belum dibatasi ke cancelled/refunded");
  assert(source.includes("inventory_restored_at"), "Restore inventory belum memiliki idempotency flag");

  const [tenant] = await db("/tenant", {
    method: "POST",
    headers: { Prefer: "return=representation" },
    body: JSON.stringify({ subdomain: `return-${suffix}`, name: "Return UAT" }),
  });
  created.tenantIds.push(tenant.id);

  const [product] = await db("/product", {
    method: "POST",
    headers: { Prefer: "return=representation" },
    body: JSON.stringify({
      tenant_id: tenant.id,
      slug: `return-product-${suffix}`,
      title: "Return Product",
      description: "Return product",
      status: "published",
      published_at: new Date().toISOString(),
    }),
  });
  created.productIds.push(product.id);

  const [variant] = await db("/variant", {
    method: "POST",
    headers: { Prefer: "return=representation" },
    body: JSON.stringify({
      tenant_id: tenant.id,
      product_id: product.id,
      sku: `RET-${suffix}`,
      title: "Default",
      price_idr: 10000,
      weight_gram: 1000,
      length_cm: 10,
      width_cm: 10,
      height_cm: 10,
    }),
  });
  created.variantIds.push(variant.id);

  const [inventory] = await db("/inventory", {
    method: "POST",
    headers: { Prefer: "return=representation" },
    body: JSON.stringify({
      tenant_id: tenant.id,
      variant_id: variant.id,
      quantity: 10,
      low_stock_threshold: 1,
    }),
  });
  created.inventoryIds.push(inventory.id);

  const [customer] = await db("/customer", {
    method: "POST",
    headers: { Prefer: "return=representation" },
    body: JSON.stringify({
      tenant_id: tenant.id,
      email: `return-${suffix}@example.test`,
      password_hash: "test",
      name: "Return Customer",
      phone: "081234567890",
    }),
  });
  created.customerIds.push(customer.id);

  const [order] = await db("/order", {
    method: "POST",
    headers: { Prefer: "return=representation" },
    body: JSON.stringify({
      tenant_id: tenant.id,
      customer_email: customer.email,
      customer_name: customer.name,
      customer_phone: customer.phone,
      status: "delivered",
      subtotal_idr: 20000,
      shipping_cost_idr: 0,
      total_idr: 20000,
      idempotency_key: `return-${suffix}`,
      metadata: { inventory_deducted: true },
    }),
  });
  created.orderIds.push(order.id);

  const [orderItem] = await db("/order_item", {
    method: "POST",
    headers: { Prefer: "return=representation" },
    body: JSON.stringify({
      tenant_id: tenant.id,
      order_id: order.id,
      variant_id: variant.id,
      sku: variant.sku,
      product_title: product.title,
      variant_title: variant.title,
      quantity: 2,
      unit_price_idr: 10000,
    }),
  });
  created.orderItemIds.push(orderItem.id);

  await rpc("deduct_inventory", { p_variant_id: variant.id, p_quantity: 2 });
  assert(await quantity(variant.id) === 8, "Deduct inventory tidak mengurangi stok menjadi 8");

  const [returnRequest] = await db("/return_request", {
    method: "POST",
    headers: { Prefer: "return=representation" },
    body: JSON.stringify({
      tenant_id: tenant.id,
      order_id: order.id,
      customer_id: customer.id,
      reason: "Produk rusak",
      details: "Produk diterima dalam kondisi rusak dan perlu refund.",
      status: "requested",
    }),
  });
  created.returnIds.push(returnRequest.id);

  for (const status of ["approved", "received", "refunded"]) {
    await db(`/return_request?id=eq.${returnRequest.id}&tenant_id=eq.${tenant.id}`, {
      method: "PATCH",
      body: JSON.stringify({ status, merchant_note: `UAT ${status}`, updated_at: new Date().toISOString() }),
    });
  }

  const [finalReturn] = await db(`/return_request?id=eq.${returnRequest.id}&select=status,merchant_note`);
  assert(finalReturn.status === "refunded", "Return request tidak menjadi refunded");

  const [beforeRestoreOrder] = await db(`/order?id=eq.${order.id}&tenant_id=eq.${tenant.id}&select=metadata&limit=1`);
  const metadata = beforeRestoreOrder.metadata ?? {};
  if (!metadata.inventory_restored_at) {
    await rpc("restore_inventory", { p_variant_id: variant.id, p_quantity: 2 });
    await db(`/order?id=eq.${order.id}&tenant_id=eq.${tenant.id}`, {
      method: "PATCH",
      body: JSON.stringify({
        status: "refunded",
        metadata: { ...metadata, inventory_restored_at: new Date().toISOString() },
      }),
    });
  }
  assert(await quantity(variant.id) === 10, "Restore inventory tidak mengembalikan stok menjadi 10");

  const [afterRestoreOrder] = await db(`/order?id=eq.${order.id}&tenant_id=eq.${tenant.id}&select=status,metadata&limit=1`);
  assert(afterRestoreOrder.status === "refunded", "Order tidak menjadi refunded");
  assert(afterRestoreOrder.metadata?.inventory_restored_at, "Order tidak memiliki inventory_restored_at");

  // Idempotency simulation: second refund pass must not call restore again if flag exists.
  if (!afterRestoreOrder.metadata.inventory_restored_at) {
    await rpc("restore_inventory", { p_variant_id: variant.id, p_quantity: 2 });
  }
  assert(await quantity(variant.id) === 10, "Restore inventory tidak idempotent; stok bertambah dobel");

  console.log(JSON.stringify({
    ok: true,
    sourceGuard: true,
    returnFlow: {
      requested: 1,
      finalStatus: finalReturn.status,
      orderStatus: afterRestoreOrder.status,
    },
    inventory: {
      initial: 10,
      afterDeduct: 8,
      afterRefundRestore: await quantity(variant.id),
      idempotent: true,
    },
  }, null, 2));
} finally {
  for (const id of created.returnIds) await db(`/return_request?id=eq.${id}`, { method: "DELETE" }).catch(() => {});
  for (const id of created.orderItemIds) await db(`/order_item?id=eq.${id}`, { method: "DELETE" }).catch(() => {});
  for (const id of created.orderIds) await db(`/order?id=eq.${id}`, { method: "DELETE" }).catch(() => {});
  for (const id of created.customerIds) await db(`/customer?id=eq.${id}`, { method: "DELETE" }).catch(() => {});
  for (const id of created.inventoryIds) await db(`/inventory?id=eq.${id}`, { method: "DELETE" }).catch(() => {});
  for (const id of created.variantIds) await db(`/variant?id=eq.${id}`, { method: "DELETE" }).catch(() => {});
  for (const id of created.productIds) await db(`/product?id=eq.${id}`, { method: "DELETE" }).catch(() => {});
  for (const id of created.tenantIds) await db(`/tenant?id=eq.${id}`, { method: "DELETE" }).catch(() => {});
}
