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
const superadminEnv = { ...rootEnv, ...readEnv(resolve("apps/superadmin/.env")) };

const postgrest = storefrontEnv.POSTGREST_URL || "http://localhost:5430";
const serviceKey = storefrontEnv.INSFORGE_SERVICE_KEY || adminEnv.INSFORGE_SERVICE_KEY || superadminEnv.INSFORGE_SERVICE_KEY;
const storefrontBase = "http://demo.localhost:3000";
const adminBase = "http://localhost:3001";
const superadminBase = "http://localhost:3002";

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

function getSetCookie(response, name) {
  const values = typeof response.headers.getSetCookie === "function"
    ? response.headers.getSetCookie()
    : [response.headers.get("set-cookie")].filter(Boolean);
  const cookie = values.find((value) => value.startsWith(`${name}=`));
  assert(cookie, `Cookie ${name} tidak ditemukan`);
  return cookie.split(";")[0];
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

function superadminCookie() {
  const username = superadminEnv.SA_USERNAME || "admin";
  const secret = superadminEnv.SA_SESSION_SECRET || "local-development-superadmin-secret-change-me";
  const exp = Math.floor(Date.now() / 1000) + 3600;
  return `sa_session=${signedCookie(JSON.stringify({ username, exp }), secret)}`;
}

async function jsonRequest(url, options = {}) {
  const response = await fetch(url, {
    ...options,
    headers: {
      "Content-Type": "application/json",
      ...(options.headers || {}),
    },
  });
  const text = await response.text();
  let json = null;
  try {
    json = text ? JSON.parse(text) : null;
  } catch {
    json = text;
  }
  return { response, json };
}

const suffix = `${Date.now()}-${randomUUID().slice(0, 8)}`;
let tenant;
let customerId;
let customerCookie;
let addressId;
let product;
let createdProductId;
let createdVariantId;
let orderId;
let orderItemId;
let storefrontChatId;
let supportConversationId;
let adminUserId;
let adminMembershipId;

try {
  [tenant] = await db("/tenant?subdomain=eq.demo&select=id,name,subdomain&limit=1");
  assert(tenant, "Tenant demo tidak ditemukan");

  const existingProducts = await db(
    `/product?tenant_id=eq.${tenant.id}&status=eq.published&select=id,slug,title&limit=1`,
  );
  product = existingProducts[0] ?? null;
  if (!product) {
    const rows = await db("/product", {
      method: "POST",
      headers: { Prefer: "return=representation" },
      body: JSON.stringify({
        tenant_id: tenant.id,
        slug: `uat-product-${suffix}`,
        title: "UAT Product",
        description: "Produk dummy UAT",
        status: "published",
        published_at: new Date().toISOString(),
      }),
    });
    product = rows[0];
    createdProductId = product.id;
  }

  const variants = await db(`/variant?tenant_id=eq.${tenant.id}&product_id=eq.${product.id}&select=id,sku,title,price_idr&limit=1`);
  let variant = variants[0] ?? null;
  if (!variant) {
    const rows = await db("/variant", {
      method: "POST",
      headers: { Prefer: "return=representation" },
      body: JSON.stringify({
        tenant_id: tenant.id,
        product_id: product.id,
        sku: `UAT-${suffix}`,
        title: "Default",
        price_idr: 25000,
        weight_gram: 1000,
        length_cm: 10,
        width_cm: 10,
        height_cm: 10,
      }),
    });
    variant = rows[0];
    createdVariantId = variant.id;
  }

  const email = `uat-${suffix}@example.test`;
  const password = `Pass-${suffix}`;
  const register = await jsonRequest(`${storefrontBase}/api/auth/customer`, {
    method: "POST",
    body: JSON.stringify({
      action: "register",
      tenant_id: tenant.id,
      email,
      password,
      name: "Customer UAT",
      phone: "081234567890",
    }),
  });
  assert(register.response.status === 200, `Registrasi customer gagal: ${register.response.status}`);
  customerId = register.json.customer.id;
  const registerCookie = getSetCookie(register.response, "storefront_customer");

  const login = await jsonRequest(`${storefrontBase}/api/auth/customer`, {
    method: "POST",
    body: JSON.stringify({
      action: "login",
      tenant_id: tenant.id,
      email,
      password,
    }),
  });
  assert(login.response.status === 200, `Login customer gagal: ${login.response.status}`);
  customerCookie = getSetCookie(login.response, "storefront_customer");

  const logout = await fetch(`${storefrontBase}/api/auth/customer/logout`, {
    method: "POST",
    headers: { Cookie: registerCookie },
  });
  assert(logout.status === 200, `Logout customer gagal: ${logout.status}`);
  assert((logout.headers.get("set-cookie") || "").includes("storefront_customer="), "Logout tidak menghapus cookie customer");

  const address = await jsonRequest(`${storefrontBase}/api/account/addresses`, {
    method: "POST",
    headers: { Cookie: customerCookie },
    body: JSON.stringify({
      label: "Rumah UAT",
      recipient: "Customer UAT",
      phone: "081234567890",
      address_line: "Jl. UAT No. 1",
      province: "DKI Jakarta",
      city: "Jakarta Selatan",
      district: "Kebayoran Baru",
      village: "Senayan",
      postal_code: "12190",
      is_primary: true,
    }),
  });
  assert(address.response.status === 201, `Tambah alamat gagal: ${address.response.status}`);
  addressId = address.json.id;

  const addresses = await jsonRequest(`${storefrontBase}/api/account/addresses`, {
    headers: { Cookie: customerCookie },
  });
  assert(addresses.response.status === 200 && addresses.json.some((item) => item.id === addressId), "List alamat tidak memuat alamat UAT");

  const wishlistAdd = await jsonRequest(`${storefrontBase}/api/account/wishlist`, {
    method: "POST",
    headers: { Cookie: customerCookie },
    body: JSON.stringify({
      slug: product.slug,
      title: product.title,
      image_url: "",
      price_idr: variant.price_idr,
    }),
  });
  assert(wishlistAdd.response.status === 200, `Tambah wishlist gagal: ${wishlistAdd.response.status}`);
  const wishlistList = await jsonRequest(`${storefrontBase}/api/account/wishlist`, {
    headers: { Cookie: customerCookie },
  });
  assert(wishlistList.response.status === 200 && wishlistList.json.some((item) => item.product_slug === product.slug), "Wishlist tidak terbaca");
  const wishlistDelete = await fetch(`${storefrontBase}/api/account/wishlist?slug=${encodeURIComponent(product.slug)}`, {
    method: "DELETE",
    headers: { Cookie: customerCookie },
  });
  assert(wishlistDelete.status === 200, `Hapus wishlist gagal: ${wishlistDelete.status}`);

  const invalidVoucher = await jsonRequest(`${storefrontBase}/api/voucher/validate`, {
    method: "POST",
    body: JSON.stringify({ tenant_id: tenant.id, code: `INVALID-${suffix}`, subtotal_idr: 50000 }),
  });
  assert(invalidVoucher.response.status === 200 && invalidVoucher.json.valid === false, "Voucher invalid tidak ditolak");

  const invalidTrack = await fetch(`${storefrontBase}/api/track?tenant_id=${tenant.id}&order_id=${randomUUID()}&email=${encodeURIComponent(email)}`);
  assert(invalidTrack.status === 404, `Tracking invalid harus 404, menerima ${invalidTrack.status}`);

  const chatStart = await jsonRequest(`${storefrontBase}/api/chat`, {
    method: "POST",
    body: JSON.stringify({
      tenant_id: tenant.id,
      customer_name: "Customer UAT",
      customer_email: email,
      content: "Halo tenant, ini chat pelanggan UAT.",
    }),
  });
  assert(chatStart.response.status === 201, `Chat pelanggan gagal dibuat: ${chatStart.response.status}`);
  storefrontChatId = chatStart.json.conversation_id;
  const chatCookie = getSetCookie(chatStart.response, "storefront_chat_access");
  const chatRead = await jsonRequest(`${storefrontBase}/api/chat?conversation_id=${storefrontChatId}`, {
    headers: { Cookie: chatCookie },
  });
  assert(chatRead.response.status === 200 && chatRead.json.length > 0, "Chat pelanggan tidak dapat dibaca dengan signed access");

  const chatReadNoCookie = await fetch(`${storefrontBase}/api/chat?conversation_id=${storefrontChatId}`);
  assert(chatReadNoCookie.status === 403, `Chat pelanggan tanpa signed access harus 403, menerima ${chatReadNoCookie.status}`);

  orderId = (await db("/order", {
    method: "POST",
    headers: { Prefer: "return=representation" },
    body: JSON.stringify({
      tenant_id: tenant.id,
      customer_email: email,
      customer_name: "Customer UAT",
      customer_phone: "081234567890",
      status: "paid",
      subtotal_idr: variant.price_idr,
      shipping_cost_idr: 0,
      total_idr: variant.price_idr,
      idempotency_key: `uat-surface-${suffix}`,
    }),
  }))[0].id;
  orderItemId = (await db("/order_item", {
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
  }))[0].id;

  const accountOrders = await fetch(`${storefrontBase}/account/orders`, {
    headers: { Cookie: customerCookie },
    redirect: "manual",
  });
  assert(accountOrders.status === 200, `Pesanan Saya tidak terbuka: ${accountOrders.status}`);
  const accountOrdersHtml = await accountOrders.text();
  assert(accountOrdersHtml.includes(orderId.slice(0, 8)), "Pesanan Saya tidak menampilkan order customer");

  const invoiceNoCookie = await fetch(`${storefrontBase}/api/account/orders/${orderId}/invoice`);
  assert(invoiceNoCookie.status === 401, `Invoice tanpa session harus 401, menerima ${invoiceNoCookie.status}`);
  const invoice = await fetch(`${storefrontBase}/api/account/orders/${orderId}/invoice`, {
    headers: { Cookie: customerCookie },
  });
  assert(invoice.status === 200, `Invoice customer gagal: ${invoice.status}`);
  assert((invoice.headers.get("content-disposition") || "").includes("invoice-"), "Invoice tidak memakai attachment filename");

  adminUserId = randomUUID();
  const membershipRows = await db("/user_membership", {
    method: "POST",
    headers: { Prefer: "return=representation" },
    body: JSON.stringify({
      tenant_id: tenant.id,
      user_id: adminUserId,
      role: "staff",
      status: "active",
      display_name: "Merchant UAT",
      email: `merchant-${suffix}@example.test`,
    }),
  });
  adminMembershipId = membershipRows[0].id;
  const adminCookie = adminUserCookie({ id: adminUserId, email: `merchant-${suffix}@example.test` });

  const supportCreate = await jsonRequest(`${adminBase}/api/support`, {
    method: "POST",
    headers: { Cookie: adminCookie },
    body: JSON.stringify({
      subject: `Support UAT ${suffix}`,
      content: "Halo superadmin, ini live support merchant UAT.",
    }),
  });
  assert(supportCreate.response.status === 201, `Live support merchant gagal dibuat: ${supportCreate.response.status}`);
  supportConversationId = supportCreate.json.conversation_id;

  const superadminList = await jsonRequest(`${superadminBase}/api/chats`, {
    headers: { Cookie: superadminCookie() },
  });
  assert(superadminList.response.status === 200, `Superadmin chat list gagal: ${superadminList.response.status}`);
  assert(superadminList.json.conversations.some((item) => item.id === supportConversationId), "Live support merchant tidak muncul di superadmin");
  assert(!superadminList.json.conversations.some((item) => item.id === storefrontChatId), "Chat pelanggan tenant bocor ke live support superadmin");

  const superadminReply = await jsonRequest(`${superadminBase}/api/chats/${supportConversationId}`, {
    method: "POST",
    headers: { Cookie: superadminCookie() },
    body: JSON.stringify({ content: "Baik, kami bantu cek." }),
  });
  assert(superadminReply.response.status === 200, `Balasan superadmin gagal: ${superadminReply.response.status}`);

  const closeSupport = await fetch(`${superadminBase}/api/chats/${supportConversationId}`, {
    method: "PATCH",
    headers: { Cookie: superadminCookie() },
  });
  assert(closeSupport.status === 200, `Close live support gagal: ${closeSupport.status}`);
  const [closedSupport] = await db(`/support_conversation?id=eq.${supportConversationId}&select=status`);
  assert(closedSupport.status === "closed", "Status live support tidak menjadi closed");

  const stubSource = readFileSync(resolve("apps/storefront/src/app/actions/payment-stub.ts"), "utf8");
  assert(
    stubSource.includes('process.env.NODE_ENV === "production"') && stubSource.includes("Payment stub dinonaktifkan di production"),
    "Payment stub production guard tidak ditemukan",
  );

  console.log(JSON.stringify({
    ok: true,
    customer: {
      register: register.response.status,
      login: login.response.status,
      logout: logout.status,
      addressCreate: address.response.status,
      accountOrders: accountOrders.status,
      invoice: invoice.status,
      invoiceUnauthorized: invoiceNoCookie.status,
    },
    wishlist: {
      add: wishlistAdd.response.status,
      list: wishlistList.response.status,
      delete: wishlistDelete.status,
    },
    voucherInvalidRejected: true,
    trackingInvalidStatus: invalidTrack.status,
    storefrontChat: {
      created: chatStart.response.status,
      readWithAccess: chatRead.response.status,
      readWithoutAccess: chatReadNoCookie.status,
    },
    liveSupport: {
      created: supportCreate.response.status,
      visibleInSuperadmin: true,
      customerChatExcludedFromSuperadmin: true,
      superadminReply: superadminReply.response.status,
      close: closeSupport.status,
      status: closedSupport.status,
    },
    paymentStubProductionGuard: true,
  }, null, 2));
} finally {
  if (supportConversationId) {
    await db(`/support_message?conversation_id=eq.${supportConversationId}`, { method: "DELETE" }).catch(() => {});
    await db(`/support_conversation?id=eq.${supportConversationId}`, { method: "DELETE" }).catch(() => {});
  }
  if (adminMembershipId) {
    await db(`/user_membership?id=eq.${adminMembershipId}`, { method: "DELETE" }).catch(() => {});
  }
  if (storefrontChatId) {
    await db(`/chat_message?conversation_id=eq.${storefrontChatId}`, { method: "DELETE" }).catch(() => {});
    await db(`/chat_conversation?id=eq.${storefrontChatId}`, { method: "DELETE" }).catch(() => {});
  }
  if (orderItemId) await db(`/order_item?id=eq.${orderItemId}`, { method: "DELETE" }).catch(() => {});
  if (orderId) await db(`/order?id=eq.${orderId}`, { method: "DELETE" }).catch(() => {});
  if (addressId) await db(`/address?id=eq.${addressId}`, { method: "DELETE" }).catch(() => {});
  if (customerId) {
    await db(`/customer_wishlist?tenant_id=eq.${tenant.id}&customer_id=eq.${customerId}`, { method: "DELETE" }).catch(() => {});
    await db(`/customer?id=eq.${customerId}`, { method: "DELETE" }).catch(() => {});
  }
  if (createdVariantId) await db(`/variant?id=eq.${createdVariantId}`, { method: "DELETE" }).catch(() => {});
  if (createdProductId) await db(`/product?id=eq.${createdProductId}`, { method: "DELETE" }).catch(() => {});
}
