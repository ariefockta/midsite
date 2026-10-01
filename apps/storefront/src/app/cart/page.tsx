import Link from "next/link";
import { getTenantFromHeaders } from "@/lib/tenant";
import { fetchTenantBySubdomain } from "@/lib/insforge";
import { readCart } from "@/lib/cart-store";
import { formatRupiah } from "@/lib/utils";
import { cartSubtotalIdr, resolveCartItems } from "@/lib/cart-pricing";
import { StorefrontHeader } from "@/components/storefront-header";
import { StorefrontFooter } from "@/components/storefront-footer";
import { removeFromCartAction, updateCartQtyAction } from "@/app/actions/cart";
import { getThemeForTenant } from "@/lib/theme";
import { getTenantPlanId } from "@/lib/tenant-plan";

export default async function CartPage() {
  const { subdomain, tenantId } = await getTenantFromHeaders();
  if (!subdomain || !tenantId) {
    return (
      <main className="flex-grow flex items-center justify-center">
        <p className="text-body-lg text-on-surface-variant">Buka via subdomain toko.</p>
      </main>
    );
  }
  const tenant = await fetchTenantBySubdomain(subdomain);
  if (!tenant) return null;
  const theme = await getThemeForTenant(tenant.id);
  const planId = await getTenantPlanId(tenant.id);

  const cart = await readCart(tenant.id);
  const resolvedItems = await resolveCartItems(tenant.id, cart);
  const subtotal = cartSubtotalIdr(resolvedItems);
  const shippingEstimate = 15000;
  const total = subtotal + shippingEstimate;

  return (
    <>
      <StorefrontHeader tenantId={tenant.id} tenantName={tenant.name} content={theme.content} templateId={theme.templateId} planId={planId} logoUrl={theme.logoUrl} />
      <main className="flex-grow bg-surface">
        <div className="max-w-container mx-auto px-margin-mobile md:px-margin-desktop py-8 md:py-12">
          {/* Breadcrumbs */}
          <nav className="flex items-center gap-2 text-on-surface-variant font-label text-label-sm mb-6">
            <Link href="/" className="hover:text-primary transition-colors">Home</Link>
            <span className="material-symbols-outlined text-[16px]">chevron_right</span>
            <span className="text-on-surface font-medium">Keranjang</span>
          </nav>

          <h1 className="text-headline-md text-on-surface mb-8">
            Keranjang Belanja
            {cart.items.length > 0 && (
              <span className="text-body-lg text-on-surface-variant ml-2">
                ({cart.items.length} item)
              </span>
            )}
          </h1>

          {resolvedItems.length === 0 ? (
            <div className="bg-surface-container-lowest rounded-2xl border border-outline-variant/30 p-12 text-center">
              <span className="material-symbols-outlined text-[64px] text-outline-variant/50 mb-4">
                shopping_cart
              </span>
              <p className="text-body-lg text-on-surface-variant mb-6">
                Keranjang Anda masih kosong.
              </p>
              <Link
                href="/"
                className="bg-primary text-on-primary text-body-md font-semibold py-3 px-8 rounded-full inline-flex items-center gap-2 hover:bg-primary-container transition-all shadow-btn-primary"
              >
                Mulai Belanja
                <span className="material-symbols-outlined text-[18px]">arrow_forward</span>
              </Link>
            </div>
          ) : (
            <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
              {/* Cart Items */}
              <div className="lg:col-span-2 flex flex-col gap-4">
                {resolvedItems.map((item) => (
                  <div
                    key={item.variantId}
                    className="bg-surface-container-lowest rounded-2xl border border-outline-variant/20 p-4 md:p-6 flex gap-4 md:gap-6 shadow-card"
                  >
                    <div className="h-24 w-24 flex-shrink-0 overflow-hidden rounded-xl border border-outline-variant/20 bg-surface-container-high md:h-32 md:w-32">
                      {item.imageUrl ? (
                        <img
                          src={item.imageUrl}
                          alt={item.productTitle}
                          className="h-full w-full object-contain bg-white"
                        />
                      ) : (
                        <div className="flex h-full w-full items-center justify-center">
                          <span className="material-symbols-outlined text-[32px] text-outline-variant/50">
                            image
                          </span>
                        </div>
                      )}
                    </div>

                    {/* Info */}
                    <div className="flex-1 flex flex-col justify-between">
                      <div>
                        <Link
                          href={`/p/${item.productSlug}`}
                          className="text-title-lg text-on-surface hover:text-primary transition-colors line-clamp-1"
                        >
                          {item.productTitle}
                        </Link>
                        <p className="text-body-md text-on-surface-variant mt-1">
                          {item.variantTitle || item.sku}
                        </p>
                        <p className="text-body-lg text-secondary font-semibold mt-2">
                          {formatRupiah(item.unitPriceIdr)}
                        </p>
                      </div>

                      <div className="flex items-center justify-between mt-4">
                        {/* Quantity */}
                        <form action={updateCartQtyAction} className="flex items-center gap-0 border border-outline-variant rounded-lg overflow-hidden">
                          <input type="hidden" name="tenant_id" value={tenant.id} />
                          <input type="hidden" name="variant_id" value={item.variantId} />
                          <button
                            type="submit"
                            name="quantity"
                            value={Math.max(1, item.quantity - 1)}
                            className="px-3 py-2 text-on-surface-variant hover:bg-surface-container transition-colors"
                          >
                            <span className="material-symbols-outlined text-[18px]">remove</span>
                          </button>
                          <span className="px-4 py-2 text-body-md font-semibold text-on-surface border-x border-outline-variant min-w-[2.5rem] text-center">
                            {item.quantity}
                          </span>
                          <button
                            type="submit"
                            name="quantity"
                            value={Math.min(99, item.quantity + 1)}
                            className="px-3 py-2 text-on-surface-variant hover:bg-surface-container transition-colors"
                          >
                            <span className="material-symbols-outlined text-[18px]">add</span>
                          </button>
                        </form>

                        {/* Remove */}
                        <form action={removeFromCartAction}>
                          <input type="hidden" name="tenant_id" value={tenant.id} />
                          <input type="hidden" name="variant_id" value={item.variantId} />
                          <button
                            type="submit"
                            className="text-on-surface-variant hover:text-error transition-colors p-2 rounded-full hover:bg-error-container/20"
                          >
                            <span className="material-symbols-outlined text-[20px]">delete</span>
                          </button>
                        </form>
                      </div>
                    </div>
                  </div>
                ))}
              </div>

              {/* Order Summary */}
              <div className="lg:col-span-1">
                <div className="bg-surface-container-lowest rounded-2xl border border-outline-variant/20 p-6 shadow-card sticky top-24">
                  <h2 className="text-title-lg text-on-surface mb-6">Ringkasan Pesanan</h2>
                  <dl className="space-y-3 text-body-md">
                    <div className="flex justify-between">
                      <dt className="text-on-surface-variant">Subtotal</dt>
                      <dd className="text-on-surface font-medium">{formatRupiah(subtotal)}</dd>
                    </div>
                    <div className="flex justify-between">
                      <dt className="text-on-surface-variant">Estimasi Ongkir</dt>
                      <dd className="text-on-surface font-medium">{formatRupiah(shippingEstimate)}</dd>
                    </div>
                    <div className="h-px bg-outline-variant/50 my-2" />
                    <div className="flex justify-between text-body-lg">
                      <dt className="text-on-surface font-semibold">Total</dt>
                      <dd className="text-secondary font-bold">{formatRupiah(total)}</dd>
                    </div>
                  </dl>

                  <Link
                    href="/checkout"
                    className="mt-6 w-full bg-primary hover:bg-primary-container text-on-primary text-body-md font-semibold py-4 rounded-full transition-all shadow-btn-primary hover:shadow-btn-primary-hover flex items-center justify-center gap-2"
                  >
                    Lanjut ke Pembayaran
                    <span className="material-symbols-outlined text-[18px]">arrow_forward</span>
                  </Link>

                  <Link
                    href="/"
                    className="mt-3 w-full border border-outline-variant text-on-surface text-body-md font-medium py-3 rounded-full hover:bg-surface-container transition-all flex items-center justify-center gap-2"
                  >
                    Lanjut Belanja
                  </Link>
                </div>
              </div>
            </div>
          )}
        </div>
      </main>
      <StorefrontFooter tenantName={tenant.name} content={theme.content} templateId={theme.templateId} planId={planId} />
    </>
  );
}
