import Link from "next/link";
import { redirect } from "next/navigation";
import { fetchTenantBySubdomain } from "@/lib/insforge";
import { getTenantFromHeaders } from "@/lib/tenant";
import { readCart } from "@/lib/cart-store";
import { formatRupiah } from "@/lib/utils";
import { StorefrontHeader } from "@/components/storefront-header";
import CheckoutForm from "./form";
import { checkoutAction } from "@/app/actions/checkout";
import { getThemeForTenant } from "@/lib/theme";
import { getCustomerSession } from "@/lib/customer-session";
import { serviceHeaders } from "@/lib/postgrest-service";
import { cartSubtotalIdr, cartTotalWeightGram, resolveCartItems } from "@/lib/cart-pricing";
import { getManualPaymentSettings } from "@/lib/manual-payment";
import { getTenantPlanId } from "@/lib/tenant-plan";

const SHIPPING_COST = 15000;
const MIDTRANS_CLIENT_KEY = process.env.MIDTRANS_CLIENT_KEY ?? "";
const MIDTRANS_IS_SANDBOX = process.env.MIDTRANS_IS_PRODUCTION !== "true";

interface SavedAddress {
  id: string;
  label: string;
  recipient: string;
  phone: string;
  address_line: string;
  province: string;
  city: string;
  district: string;
  village: string;
  postal_code: string;
  is_primary: boolean;
}

async function getCustomerCheckoutData(tenantId: string, customerId: string) {
  const base = process.env.POSTGREST_URL ?? "http://localhost:5430";
  const [customerRes, addressRes] = await Promise.all([
    fetch(`${base}/customer?tenant_id=eq.${encodeURIComponent(tenantId)}&id=eq.${encodeURIComponent(customerId)}&select=name,email,phone&limit=1`, { headers: serviceHeaders(), cache: "no-store" }),
    fetch(`${base}/address?tenant_id=eq.${encodeURIComponent(tenantId)}&customer_id=eq.${encodeURIComponent(customerId)}&select=*&order=is_primary.desc,created_at.desc`, { headers: serviceHeaders(), cache: "no-store" }),
  ]);
  const customers = customerRes.ok ? await customerRes.json() : [];
  const addresses = addressRes.ok ? await addressRes.json() as SavedAddress[] : [];
  return { customer: customers[0] ?? null, addresses };
}

export default async function CheckoutPage() {
  const { tenantId, subdomain } = await getTenantFromHeaders();
  if (!tenantId || !subdomain) {
    return (
      <main className="flex-grow flex items-center justify-center">
        <p className="text-body-lg text-on-surface-variant">Buka via subdomain toko.</p>
      </main>
    );
  }
  const tenant = await fetchTenantBySubdomain(subdomain);
  if (!tenant) return null;
  const theme = await getThemeForTenant(tenant.id);

  // ponytail: Starter plan uses WhatsApp only, no checkout flow
  const planId = await getTenantPlanId(tenant.id);
  if (planId === "starter") redirect("/");

  const customerSession = await getCustomerSession();
  const checkoutData = customerSession
    ? await getCustomerCheckoutData(tenant.id, customerSession.id)
    : { customer: null, addresses: [] as SavedAddress[] };
  if (customerSession && !String(checkoutData.customer?.phone ?? "").trim()) {
    redirect("/account/profile?complete=phone&next=/checkout");
  }

  const cart = await readCart(tenant.id);
  if (cart.items.length === 0) {
    return (
      <>
        <StorefrontHeader tenantId={tenant.id} tenantName={tenant.name} content={theme.content} templateId={theme.templateId} />
        <main className="flex-grow flex flex-col items-center justify-center py-20">
          <span className="material-symbols-outlined text-[64px] text-outline-variant/50">
            shopping_cart
          </span>
          <p className="mt-4 text-body-lg text-on-surface-variant">Keranjang kosong.</p>
          <Link
            href="/"
            className="mt-6 bg-primary text-on-primary text-body-md font-semibold py-3 px-8 rounded-full"
          >
            Mulai Belanja
          </Link>
        </main>
      </>
    );
  }

  const resolvedItems = await resolveCartItems(tenant.id, cart);
  const subtotal = cartSubtotalIdr(resolvedItems);
  const totalWeightGram = cartTotalWeightGram(resolvedItems);
  const total = subtotal + SHIPPING_COST;
  const manualPayment = await getManualPaymentSettings(tenant.id);

  return (
    <>
      <StorefrontHeader tenantId={tenant.id} tenantName={tenant.name} content={theme.content} templateId={theme.templateId} />
      <main className="flex-grow bg-surface">
        <div className="max-w-container mx-auto px-margin-mobile md:px-margin-desktop py-5 md:py-12">
          {/* Breadcrumbs */}
          <nav className="flex items-center gap-2 text-on-surface-variant font-label text-label-sm mb-6">
            <Link href="/" className="hover:text-primary transition-colors">Home</Link>
            <span className="material-symbols-outlined text-[16px]">chevron_right</span>
            <Link href="/cart" className="hover:text-primary transition-colors">Keranjang</Link>
            <span className="material-symbols-outlined text-[16px]">chevron_right</span>
            <span className="text-on-surface font-medium">Checkout</span>
          </nav>

          <h1 className="text-headline-md text-on-surface mb-5 md:mb-8">Checkout</h1>

          <div className="grid grid-cols-1 lg:grid-cols-3 gap-5 lg:gap-8">
            {/* Form */}
            <div className="lg:col-span-2">
              {customerSession ? (
                <div className="mb-4 rounded-2xl border border-tertiary/20 bg-tertiary-container/10 p-4 flex items-start gap-3">
                  <span className="material-symbols-outlined text-tertiary text-[22px] mt-0.5">verified_user</span>
                  <div>
                    <p className="text-body-md font-semibold text-on-surface">
                      Checkout sebagai {customerSession.name || customerSession.email}
                    </p>
                    <p className="text-body-sm text-on-surface-variant mt-1">
                      Data akun akan dipakai untuk mempermudah checkout.
                    </p>
                  </div>
                </div>
              ) : (
                <div className="mb-4 rounded-2xl border border-outline-variant/20 bg-surface-container-lowest p-4 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
                  <div>
                    <p className="text-body-md font-semibold text-on-surface">Masuk untuk benefit member</p>
                    <p className="text-body-sm text-on-surface-variant mt-1">
                      Keranjang tetap aman. Anda juga bisa lanjut checkout tanpa login.
                    </p>
                  </div>
                  <div className="flex flex-wrap gap-2">
                    <Link
                      href="/auth?mode=login&next=/checkout"
                      className="px-4 py-2 rounded-full border border-outline-variant text-body-sm font-semibold text-on-surface hover:border-primary hover:text-primary transition-colors"
                    >
                      Masuk
                    </Link>
                    <Link
                      href="/auth?mode=register&next=/checkout"
                      className="px-4 py-2 rounded-full bg-primary text-on-primary text-body-sm font-semibold hover:bg-primary/90 transition-colors"
                    >
                      Daftar
                    </Link>
                  </div>
                </div>
              )}

              <div className="mb-4 rounded-2xl border border-outline-variant/20 bg-surface-container-lowest p-4 shadow-card lg:hidden">
                <h2 className="mb-4 text-title-md font-semibold text-on-surface">Ringkasan Barang</h2>
                <ul className="divide-y divide-outline-variant/30">
                  {resolvedItems.map((it) => (
                    <li key={it.variantId} className="flex items-center gap-3 py-3 text-body-md">
                      <div className="h-14 w-14 shrink-0 overflow-hidden rounded-xl border border-outline-variant/20 bg-surface-container-high">
                        {it.imageUrl ? (
                          <img src={it.imageUrl} alt={it.productTitle} className="h-full w-full object-contain bg-white" />
                        ) : (
                          <div className="flex h-full w-full items-center justify-center">
                            <span className="material-symbols-outlined text-[24px] text-outline-variant/50">image</span>
                          </div>
                        )}
                      </div>
                      <span className="min-w-0 flex-1 text-on-surface">
                        {it.productTitle}
                        <span className="ml-1 text-on-surface-variant">x {it.quantity}</span>
                      </span>
                      <span className="shrink-0 text-on-surface font-medium">
                        {formatRupiah(it.unitPriceIdr * it.quantity)}
                      </span>
                    </li>
                  ))}
                </ul>
              </div>

              <div className="bg-surface-container-lowest rounded-2xl border border-outline-variant/20 p-4 md:p-8 shadow-card">
                <h2 className="text-title-lg text-on-surface mb-6 flex items-center gap-2">
                  <span className="material-symbols-outlined text-primary">person</span>
                  Informasi Pembeli
                </h2>
                <CheckoutForm
                  tenantId={tenant.id}
                  shippingCostIdr={SHIPPING_COST}
                  midtransClientKey={MIDTRANS_CLIENT_KEY}
                  isSandbox={MIDTRANS_IS_SANDBOX}
                  initialCustomer={
                    customerSession
                      ? {
                          name: checkoutData.customer?.name ?? customerSession.name,
                          email: checkoutData.customer?.email ?? customerSession.email,
                          phone: checkoutData.customer?.phone ?? "",
                        }
                      : null
                  }
                  savedAddresses={checkoutData.addresses}
                  subtotalIdr={subtotal}
                  manualPayment={manualPayment}
                  action={checkoutAction}
                />
              </div>

              <div className="mt-5 rounded-2xl border border-outline-variant/20 bg-surface-container-lowest p-4 shadow-card lg:hidden">
                <h2 className="mb-4 text-title-md font-semibold text-on-surface">Total Pembayaran</h2>
                <dl className="space-y-3 text-body-md">
                  <div className="flex justify-between">
                    <dt className="text-on-surface-variant">Subtotal</dt>
                    <dd className="text-on-surface font-medium">{formatRupiah(subtotal)}</dd>
                  </div>
                  <div className="flex justify-between">
                    <dt className="text-on-surface-variant">Berat</dt>
                    <dd className="text-on-surface font-medium">
                      {(totalWeightGram / 1000).toLocaleString("id-ID", { maximumFractionDigits: 3 })} kg
                    </dd>
                  </div>
                  <div className="flex justify-between">
                    <dt className="text-on-surface-variant">Ongkir (flat)</dt>
                    <dd className="text-on-surface font-medium">{formatRupiah(SHIPPING_COST)}</dd>
                  </div>
                  <div className="h-px bg-outline-variant/50" />
                  <div className="flex items-end justify-between">
                    <dt className="text-body-lg font-semibold text-on-surface">Total</dt>
                    <dd className="text-headline-sm font-bold text-secondary">{formatRupiah(total)}</dd>
                  </div>
                </dl>
                <button
                  type="submit"
                  form="checkout-form"
                  className="mt-5 flex w-full items-center justify-center gap-3 rounded-full bg-primary px-5 py-4 text-body-lg font-semibold text-on-primary shadow-btn-primary transition-all duration-300 hover:bg-primary-container"
                >
                  <span className="material-symbols-outlined text-[20px]">lock</span>
                  Buat Pesanan
                </button>
              </div>
            </div>

            {/* Order Summary */}
            <div className="hidden lg:block lg:col-span-1">
              <div className="bg-surface-container-lowest rounded-2xl border border-outline-variant/20 p-4 md:p-6 shadow-card lg:sticky lg:top-24">
                <h2 className="text-title-lg text-on-surface mb-6">Ringkasan</h2>
                <ul className="divide-y divide-outline-variant/30">
                  {resolvedItems.map((it) => (
                    <li key={it.variantId} className="flex items-center gap-3 py-3 text-body-md">
                      <div className="h-14 w-14 shrink-0 overflow-hidden rounded-xl border border-outline-variant/20 bg-surface-container-high">
                        {it.imageUrl ? (
                          <img src={it.imageUrl} alt={it.productTitle} className="h-full w-full object-contain bg-white" />
                        ) : (
                          <div className="flex h-full w-full items-center justify-center">
                            <span className="material-symbols-outlined text-[24px] text-outline-variant/50">image</span>
                          </div>
                        )}
                      </div>
                      <span className="min-w-0 flex-1 text-on-surface">
                        {it.productTitle}
                        <span className="text-on-surface-variant ml-1">x {it.quantity}</span>
                      </span>
                      <span className="shrink-0 text-on-surface font-medium">
                        {formatRupiah(it.unitPriceIdr * it.quantity)}
                      </span>
                    </li>
                  ))}
                </ul>
                <dl className="mt-4 space-y-3 text-body-md border-t border-outline-variant/30 pt-4">
                  <div className="flex justify-between">
                    <dt className="text-on-surface-variant">Subtotal</dt>
                    <dd className="text-on-surface font-medium">{formatRupiah(subtotal)}</dd>
                  </div>
                  <div className="flex justify-between">
                    <dt className="text-on-surface-variant">Berat</dt>
                    <dd className="text-on-surface font-medium">
                      {(totalWeightGram / 1000).toLocaleString("id-ID", { maximumFractionDigits: 3 })} kg
                    </dd>
                  </div>
                  <div className="flex justify-between">
                    <dt className="text-on-surface-variant">Ongkir (flat)</dt>
                    <dd className="text-on-surface font-medium">{formatRupiah(SHIPPING_COST)}</dd>
                  </div>
                  <div className="h-px bg-outline-variant/50 my-2" />
                  <div className="flex justify-between text-body-lg">
                    <dt className="text-on-surface font-semibold">Total</dt>
                    <dd className="text-secondary font-bold text-headline-md">{formatRupiah(total)}</dd>
                  </div>
                </dl>

                {/* Trust */}
                <div className="mt-6 flex items-center gap-3 text-label-sm font-label text-on-surface-variant">
                  <span className="material-symbols-outlined text-[18px] text-tertiary">verified_user</span>
                  Transaksi aman & terenkripsi
                </div>
              </div>
            </div>
          </div>
        </div>
      </main>
    </>
  );
}
