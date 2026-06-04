import Link from "next/link";
import { fetchTenantBySubdomain } from "@/lib/insforge";
import { getTenantFromHeaders } from "@/lib/tenant";
import { readCart } from "@/lib/cart-store";
import { formatRupiah } from "@/lib/utils";
import { cartSubtotal } from "@midsite/domain";
import { StorefrontHeader } from "@/components/storefront-header";
import CheckoutForm from "./form";
import { checkoutAction } from "@/app/actions/checkout";

const SHIPPING_COST = 15000;
const MIDTRANS_CLIENT_KEY = process.env.MIDTRANS_CLIENT_KEY ?? "";
const MIDTRANS_IS_SANDBOX = process.env.MIDTRANS_IS_PRODUCTION !== "true";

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

  const cart = await readCart(tenant.id);
  if (cart.items.length === 0) {
    return (
      <>
        <StorefrontHeader tenantId={tenant.id} tenantName={tenant.name} />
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

  const subtotal = cartSubtotal(
    cart.items.map((i) => ({ sku: i.sku, quantity: i.quantity, unitPriceIdr: i.unitPriceIdr })),
  );
  const total = subtotal + SHIPPING_COST;

  return (
    <>
      <StorefrontHeader tenantId={tenant.id} tenantName={tenant.name} />
      <main className="flex-grow bg-surface">
        <div className="max-w-container mx-auto px-margin-mobile md:px-margin-desktop py-8 md:py-12">
          {/* Breadcrumbs */}
          <nav className="flex items-center gap-2 text-on-surface-variant font-label text-label-sm mb-6">
            <Link href="/" className="hover:text-primary transition-colors">Home</Link>
            <span className="material-symbols-outlined text-[16px]">chevron_right</span>
            <Link href="/cart" className="hover:text-primary transition-colors">Keranjang</Link>
            <span className="material-symbols-outlined text-[16px]">chevron_right</span>
            <span className="text-on-surface font-medium">Checkout</span>
          </nav>

          <h1 className="text-headline-md text-on-surface mb-8">Checkout</h1>

          <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
            {/* Form */}
            <div className="lg:col-span-2">
              <div className="bg-surface-container-lowest rounded-2xl border border-outline-variant/20 p-6 md:p-8 shadow-card">
                <h2 className="text-title-lg text-on-surface mb-6 flex items-center gap-2">
                  <span className="material-symbols-outlined text-primary">person</span>
                  Informasi Pembeli
                </h2>
                <CheckoutForm
                  tenantId={tenant.id}
                  shippingCostIdr={SHIPPING_COST}
                  midtransClientKey={MIDTRANS_CLIENT_KEY}
                  isSandbox={MIDTRANS_IS_SANDBOX}
                  action={checkoutAction}
                />
              </div>
            </div>

            {/* Order Summary */}
            <div className="lg:col-span-1">
              <div className="bg-surface-container-lowest rounded-2xl border border-outline-variant/20 p-6 shadow-card sticky top-24">
                <h2 className="text-title-lg text-on-surface mb-6">Ringkasan</h2>
                <ul className="divide-y divide-outline-variant/30">
                  {cart.items.map((it) => (
                    <li key={it.variantId} className="flex justify-between py-3 text-body-md">
                      <span className="text-on-surface">
                        {it.productTitle}
                        <span className="text-on-surface-variant ml-1">× {it.quantity}</span>
                      </span>
                      <span className="text-on-surface font-medium">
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
