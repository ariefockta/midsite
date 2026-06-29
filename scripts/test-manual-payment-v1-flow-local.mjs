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

const postgrest = storefrontEnv.POSTGREST_URL || adminEnv.POSTGREST_URL || "http://localhost:5430";
const serviceKey = storefrontEnv.INSFORGE_SERVICE_KEY || adminEnv.INSFORGE_SERVICE_KEY;
const storefrontBase = "http://demo.localhost:3000";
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

function signedCookie(value, secret) {
  const payload = Buffer.from(value).toString("base64url");
  const signature = createHmac("sha256", secret).update(payload).digest("base64url");
  return `${payload}.${signature}`;
}

function adminUserCookie(user) {
  const secret = adminEnv.ADMIN_SESSION_SECRET || adminEnv.SA_SESSION_SECRET || "local-development-admin-secret-change-me";
  return `midsite_admin_user=${signedCookie(JSON.stringify(user), secret)}`;
}

function orderAccessCookie(orderId) {
  const secret =
    storefrontEnv.ORDER_ACCESS_SECRET
    || storefrontEnv.CUSTOMER_SESSION_SECRET
    || storefrontEnv.SA_SESSION_SECRET
    || "local-development-order-access-secret";
  const payload = Buffer.from(JSON.stringify([orderId])).toString("base64url");
  const signature = createHmac("sha256", secret).update(payload).digest("base64url");
  return `storefront_order_access=${payload}.${signature}`;
}

function cartCookie(tenantId, variant, product) {
  const key = `midsite_cart_${tenantId.replaceAll("-", "")}`;
  const cart = {
    tenantId,
    items: [
      {
        variantId: variant.id,
        productSlug: product.slug,
        productTitle: product.title,
        variantTitle: variant.title,
        sku: variant.sku,
        quantity: 1,
        unitPriceIdr: variant.price_idr,
      },
    ],
  };
  return `${key}=${encodeURIComponent(JSON.stringify(cart))}`;
}

const suffix = `${Date.now()}-${randomUUID().slice(0, 8)}`;
let tenant;
let product;
let variant;
let orderId;
let orderItemId;
let adminUserId;
let adminMembershipId;
let previousContentJson;
let themeSettingsId;
let createdProductId;
let createdVariantId;

try {
  [tenant] = await db("/tenant?subdomain=eq.demo&select=id,name,subdomain&limit=1");
  assert(tenant, "Tenant demo tidak ditemukan");

  const themeRows = await db(`/theme_settings?tenant_id=eq.${tenant.id}&select=id,content_json&limit=1`);
  const theme = themeRows[0] ?? null;
  previousContentJson = theme?.content_json ?? null;
  const manualPayment = {
    enabled: true,
    bankName: "BCA",
    accountNumber: "1234567890",
    accountHolder: "Midsite UAT Store",
    qrisLabel: "QRIS Midsite UAT",
    instructions: `UAT manual payment ${suffix}. Transfer sesuai total order lalu konfirmasi ke admin toko.`,
    codEnabled: true,
  };

  if (theme) {
    themeSettingsId = theme.id;
    await db(`/theme_settings?id=eq.${theme.id}`, {
      method: "PATCH",
      body: JSON.stringify({ content_json: { ...(theme.content_json ?? {}), manualPayment } }),
    });
  } else {
    const created = await db("/theme_settings", {
      method: "POST",
      headers: { Prefer: "return=representation" },
      body: JSON.stringify({
        tenant_id: tenant.id,
        template_id: "lentera",
        primary_color: "#00535b",
        content_json: { manualPayment },
      }),
    });
    themeSettingsId = created[0].id;
  }

  const products = await db(`/product?tenant_id=eq.${tenant.id}&status=eq.published&select=id,slug,title&limit=1`);
  product = products[0] ?? null;
  if (!product) {
    const rows = await db("/product", {
      method: "POST",
      headers: { Prefer: "return=representation" },
      body: JSON.stringify({
        tenant_id: tenant.id,
        slug: `manual-payment-uat-${suffix}`,
        title: "Manual Payment UAT Product",
        description: "Produk UAT manual payment",
        status: "published",
        published_at: new Date().toISOString(),
      }),
    });
    product = rows[0];
    createdProductId = product.id;
  }

  const variants = await db(`/variant?tenant_id=eq.${tenant.id}&product_id=eq.${product.id}&select=id,sku,title,price_idr&limit=1`);
  variant = variants[0] ?? null;
  if (!variant) {
    const rows = await db("/variant", {
      method: "POST",
      headers: { Prefer: "return=representation" },
      body: JSON.stringify({
        tenant_id: tenant.id,
        product_id: product.id,
        sku: `MANUAL-UAT-${suffix}`,
        title: "Default",
        price_idr: 25000,
        stock_on_hand: 10,
        weight_gram: 500,
        length_cm: 10,
        width_cm: 10,
        height_cm: 5,
      }),
    });
    variant = rows[0];
    createdVariantId = variant.id;
    await db("/inventory", {
      method: "POST",
      body: JSON.stringify({
        tenant_id: tenant.id,
        variant_id: variant.id,
        quantity: 10,
        low_stock_threshold: 1,
      }),
    });
  }

  const checkout = await fetch(`${storefrontBase}/checkout`, {
    headers: { Cookie: cartCookie(tenant.id, variant, product) },
    redirect: "manual",
  });
  assert(checkout.status === 200, `Checkout page tidak terbuka: ${checkout.status}`);
  const checkoutHtml = await checkout.text();
  assert(checkoutHtml.includes("Transfer Bank / QRIS Toko"), "Checkout tidak menampilkan Transfer Bank / QRIS Toko");
  assert(checkoutHtml.includes("COD / Bayar di Tempat"), "Checkout tidak menampilkan COD");
  assert(checkoutHtml.includes("BCA") && checkoutHtml.includes("1234567890"), "Checkout tidak menampilkan rekening tenant");
  assert(checkoutHtml.includes("Midtrans untuk transaksi customer tenant tidak dipakai pada v1"), "Checkout belum menjelaskan strategi payment v1");
  assert(!checkoutHtml.includes("Midtrans — Multi Channel"), "Checkout masih menampilkan copy Midtrans customer lama");

  const orderRows = await db("/order", {
    method: "POST",
    headers: { Prefer: "return=representation" },
    body: JSON.stringify({
      tenant_id: tenant.id,
      customer_email: `manual-payment-${suffix}@example.test`,
      customer_name: "Manual Payment UAT",
      customer_phone: "081234567890",
      shipping_address: "Jl. UAT Manual Payment No. 1",
      shipping_province: "DKI Jakarta",
      shipping_city: "Jakarta Selatan",
      shipping_district: "Kebayoran Baru",
      shipping_village: "Senayan",
      shipping_postal_code: "12190",
      shipping_courier: "UAT Courier",
      shipping_service: "Regular",
      status: "pending_payment",
      subtotal_idr: variant.price_idr,
      voucher_discount_idr: 0,
      shipping_cost_idr: 15000,
      total_idr: variant.price_idr + 15000,
      idempotency_key: `manual-payment-flow-${suffix}`,
      payment_provider_token: `MANUAL-${suffix}`,
      payment_provider_url: null,
      payment_expires_at: new Date(Date.now() + 86400000).toISOString(),
      metadata: { payment_method: "manual_transfer", payment_flow: "tenant_manual_v1" },
    }),
  });
  orderId = orderRows[0].id;

  const itemRows = await db("/order_item", {
    method: "POST",
    headers: { Prefer: "return=representation" },
    body: JSON.stringify({
      tenant_id: tenant.id,
      order_id: orderId,
      variant_id: variant.id,
      sku: variant.sku,
      product_title: product.title,
      variant_title: variant.title,
      quantity: 1,
      unit_price_idr: variant.price_idr,
    }),
  });
  orderItemId = itemRows[0].id;

  const orderDetail = await fetch(`${storefrontBase}/order/${orderId}`, {
    headers: { Cookie: orderAccessCookie(orderId) },
    redirect: "manual",
  });
  assert(orderDetail.status === 200, `Detail order manual tidak terbuka: ${orderDetail.status}`);
  const orderHtml = await orderDetail.text();
  assert(orderHtml.includes("Instruksi pembayaran manual"), "Detail order tidak menampilkan instruksi manual");
  assert(orderHtml.includes("Midsite UAT Store"), "Detail order tidak menampilkan pemilik rekening");
  assert(!orderHtml.includes("Lanjutkan Pembayaran"), "Detail order manual masih menampilkan tombol bayar online");

  adminUserId = randomUUID();
  const membershipRows = await db("/user_membership", {
    method: "POST",
    headers: { Prefer: "return=representation" },
    body: JSON.stringify({
      tenant_id: tenant.id,
      user_id: adminUserId,
      role: "admin",
      status: "active",
      display_name: "Manual Payment Admin UAT",
      email: `manual-admin-${suffix}@example.test`,
    }),
  });
  adminMembershipId = membershipRows[0].id;
  const adminCookie = adminUserCookie({ id: adminUserId, email: `manual-admin-${suffix}@example.test` });

  const adminSettings = await fetch(`${adminBase}/settings`, {
    headers: { Cookie: adminCookie },
    redirect: "manual",
  });
  assert(adminSettings.status === 200, `Admin settings tidak terbuka: ${adminSettings.status}`);
  const settingsHtml = await adminSettings.text();
  assert(settingsHtml.includes("Pembayaran Customer Tenant"), "Admin settings tidak menampilkan section pembayaran customer");
  assert(settingsHtml.includes("Simpan Pembayaran Customer"), "Admin settings tidak menampilkan tombol simpan payment customer");

  const adminOrder = await fetch(`${adminBase}/orders/${orderId}`, {
    headers: { Cookie: adminCookie },
    redirect: "manual",
  });
  assert(adminOrder.status === 200, `Admin order detail tidak terbuka: ${adminOrder.status}`);
  const adminOrderHtml = await adminOrder.text();
  assert(adminOrderHtml.includes("Tandai Paid"), "Admin order detail tidak menampilkan aksi Tandai Paid");

  await db(`/order?id=eq.${orderId}&tenant_id=eq.${tenant.id}&status=eq.pending_payment`, {
    method: "PATCH",
    body: JSON.stringify({ status: "paid" }),
  });
  const [paidOrder] = await db(`/order?id=eq.${orderId}&tenant_id=eq.${tenant.id}&select=status,payment_provider_token,metadata&limit=1`);
  assert(paidOrder.status === "paid", "Order manual tidak berubah menjadi paid pada simulasi verifikasi admin");
  assert(String(paidOrder.payment_provider_token).startsWith("MANUAL-"), "Token payment manual tidak tersimpan");
  assert(paidOrder.metadata?.payment_flow === "tenant_manual_v1", "Metadata payment_flow manual tidak tersimpan");

  console.log(JSON.stringify({
    ok: true,
    checkout: {
      status: checkout.status,
      showsManualTransfer: true,
      showsCod: true,
      hidesMidtransCustomerCopy: true,
    },
    orderDetail: {
      status: orderDetail.status,
      showsManualInstruction: true,
      hidesOnlinePayButton: true,
    },
    admin: {
      settingsStatus: adminSettings.status,
      orderStatus: adminOrder.status,
      canMarkPaid: true,
    },
    simulatedVerification: {
      status: paidOrder.status,
      tokenPrefix: "MANUAL-",
    },
  }, null, 2));
} finally {
  if (orderItemId) await db(`/order_item?id=eq.${orderItemId}`, { method: "DELETE" }).catch(() => {});
  if (orderId) await db(`/order?id=eq.${orderId}`, { method: "DELETE" }).catch(() => {});
  if (adminMembershipId) await db(`/user_membership?id=eq.${adminMembershipId}`, { method: "DELETE" }).catch(() => {});
  if (createdVariantId) await db(`/inventory?variant_id=eq.${createdVariantId}`, { method: "DELETE" }).catch(() => {});
  if (createdVariantId) await db(`/variant?id=eq.${createdVariantId}`, { method: "DELETE" }).catch(() => {});
  if (createdProductId) await db(`/product?id=eq.${createdProductId}`, { method: "DELETE" }).catch(() => {});
  if (themeSettingsId && previousContentJson !== null) {
    await db(`/theme_settings?id=eq.${themeSettingsId}`, {
      method: "PATCH",
      body: JSON.stringify({ content_json: previousContentJson }),
    }).catch(() => {});
  }
}
