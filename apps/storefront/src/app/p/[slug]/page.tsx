import type { Metadata } from "next";
import { getTenantFromHeaders } from "@/lib/tenant";
import { fetchTenantBySubdomain, getProductBySlug, listAffiliateLinksForProduct, listProductSections, listPublishedProducts } from "@/lib/insforge";
import { StorefrontHeader } from "@/components/storefront-header";
import { StorefrontFooter } from "@/components/storefront-footer";
import { ProductDetailClient } from "@/components/product-detail-client";
import { AffiliateProductDetail } from "@/components/affiliate-product-detail";
import { DropshipLanding } from "@/components/dropship-landing";
import { ProductCard } from "@/components/product-card";
import Link from "next/link";
import { notFound } from "next/navigation";
import { getThemeForTenant } from "@/lib/theme";
import { getCustomerSession } from "@/lib/customer-session";
import { serviceHeaders } from "@/lib/postgrest-service";
import { ProductReviewForm } from "@/components/product-review-form";
import { getTenantPlanId } from "@/lib/tenant-plan";

const POSTGREST_URL = process.env.POSTGREST_URL ?? "http://localhost:5430";
const ADMIN_PUBLIC_ORIGIN = process.env.ADMIN_PUBLIC_ORIGIN ?? "http://localhost:3001";

function normalizePublicUrl(url: string | null | undefined): string | null {
  if (!url) return null;
  if (url.startsWith("http://") || url.startsWith("https://")) return url;
  if (url.startsWith("/uploads/")) return `${ADMIN_PUBLIC_ORIGIN}${url}`;
  return url;
}

async function getProductImages(productId: string): Promise<string[]> {
  try {
    const res = await fetch(
      `${POSTGREST_URL}/product_image?product_id=eq.${productId}&select=public_url&order=order_index.asc`,
      { cache: "no-store" },
    );
    if (!res.ok) return [];
    const rows = await res.json();
    return rows
      .map((r: { public_url: string }) => normalizePublicUrl(r.public_url))
      .filter((url: string | null): url is string => Boolean(url));
  } catch { return []; }
}

interface ProductReview {
  id: string;
  rating: number;
  title: string;
  comment: string;
  created_at: string;
  customer: { name: string } | null;
}

async function getProductReviews(productId: string): Promise<ProductReview[]> {
  const res = await fetch(
    `${POSTGREST_URL}/product_review?product_id=eq.${productId}&status=eq.published&select=id,rating,title,comment,created_at,customer(name)&order=created_at.desc`,
    { cache: "no-store" },
  );
  return res.ok ? res.json() : [];
}

async function getReviewEligibility(productId: string, tenantId: string, customerEmail: string) {
  const [variantRes, orderRes] = await Promise.all([
    fetch(`${POSTGREST_URL}/variant?tenant_id=eq.${tenantId}&product_id=eq.${productId}&select=id`, { cache: "no-store" }),
    fetch(`${POSTGREST_URL}/order?tenant_id=eq.${tenantId}&customer_email=eq.${encodeURIComponent(customerEmail)}&status=eq.delivered&select=id`, { headers: serviceHeaders(), cache: "no-store" }),
  ]);
  if (!variantRes.ok || !orderRes.ok) return false;
  const variantIds = ((await variantRes.json()) as Array<{ id: string }>).map((row) => row.id);
  const orderIds = ((await orderRes.json()) as Array<{ id: string }>).map((row) => row.id);
  if (!variantIds.length || !orderIds.length) return false;
  const itemRes = await fetch(
    `${POSTGREST_URL}/order_item?order_id=in.(${orderIds.join(",")})&variant_id=in.(${variantIds.join(",")})&select=id&limit=1`,
    { headers: serviceHeaders(), cache: "no-store" },
  );
  return itemRes.ok && ((await itemRes.json()) as unknown[]).length > 0;
}

interface Props {
  params: Promise<{ slug: string }>;
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  try {
    const { slug } = await params;
    const { tenantId, subdomain } = await getTenantFromHeaders();
    if (!tenantId || !subdomain) return {};

    const tenant = await fetchTenantBySubdomain(subdomain);
    if (!tenant) return {};

    const theme = await getThemeForTenant(tenant.id);
    const storeName = tenant.name || "Toko Online";
    const storeLogo = normalizePublicUrl(theme.logoUrl);

    const product = await getProductBySlug(tenant.id, slug);
    if (!product) {
      // Product missing: fall back to store-level metadata.
      const description = theme.content.footer.description || `Belanja di ${storeName}`;
      const images = storeLogo ? [storeLogo] : [];
      return {
        title: storeName,
        description,
        openGraph: { type: "website", title: storeName, description, siteName: storeName, images, locale: "id_ID" },
        twitter: { card: "summary_large_image", title: storeName, description, images },
      };
    }

    const title = product.title || storeName;
    const rawDescription = product.description || `Beli ${title} di ${storeName}`;
    const description =
      rawDescription.length > 160 ? `${rawDescription.slice(0, 157)}...` : rawDescription;

    // Product's first image, else store logo, else nothing.
    const productImages = await getProductImages(product.id);
    const ogImage = productImages[0] ?? storeLogo;
    const images = ogImage ? [ogImage] : [];

    return {
      title,
      description,
      openGraph: {
        type: "website",
        title,
        description,
        siteName: storeName,
        images,
        locale: "id_ID",
      },
      twitter: {
        card: "summary_large_image",
        title,
        description,
        images,
      },
    };
  } catch {
    // Any failure falls back to the generic platform metadata — never throw.
    return {};
  }
}

export default async function ProductPage({ params }: Props) {
  const { slug } = await params;
  const { tenantId, subdomain } = await getTenantFromHeaders();
  if (!tenantId || !subdomain) notFound();

  const tenant = await fetchTenantBySubdomain(subdomain);
  if (!tenant) notFound();

  const product = await getProductBySlug(tenant.id, slug);
  if (!product) notFound();

  // Toko afiliasi: render detail link-hub (judul, deskripsi, gambar, tombol),
  // tanpa cart/review. Alur ecommerce di bawah tetap utuh.
  if (tenant.store_type === "affiliate") {
    const [productImages, affiliateLinks, planId] = await Promise.all([
      getProductImages(product.id),
      listAffiliateLinksForProduct(product.id),
      getTenantPlanId(tenant.id),
    ]);
    const theme = await getThemeForTenant(tenant.id);
    return (
      <>
        <StorefrontHeader tenantId={tenant.id} tenantName={tenant.name} content={theme.content} templateId={theme.templateId} planId={planId} logoUrl={theme.logoUrl} />
        <main className="flex-grow bg-surface">
          <div className="max-w-container mx-auto px-margin-mobile md:px-margin-desktop py-8 md:py-10">
            <nav className="flex items-center gap-2 text-on-surface-variant font-label text-label-sm mb-8">
              <Link href="/" className="hover:text-primary transition-colors">Home</Link>
              <span className="material-symbols-outlined text-[16px]">chevron_right</span>
              <span className="text-on-surface font-medium">{product.title}</span>
            </nav>
            <AffiliateProductDetail
              title={product.title}
              description={product.description}
              images={productImages}
              links={affiliateLinks}
            />
          </div>
        </main>
        <StorefrontFooter tenantName={tenant.name} content={theme.content} templateId={theme.templateId} planId={planId} />
      </>
    );
  }

  // Toko dropship: render produk sebagai landing page full-page dari
  // product_section terurut. Alur ecommerce di bawah tetap utuh.
  if (tenant.store_type === "dropship") {
    const [sections, theme, planId] = await Promise.all([
      listProductSections(tenant.id, product.id),
      getThemeForTenant(tenant.id),
      getTenantPlanId(tenant.id),
    ]);
    return (
      <>
        <StorefrontHeader tenantId={tenant.id} tenantName={tenant.name} content={theme.content} templateId={theme.templateId} planId={planId} logoUrl={theme.logoUrl} />
        <main className="flex-grow w-full">
          <DropshipLanding productTitle={product.title} sections={sections} primaryColor={theme.primaryColor} />
        </main>
        <StorefrontFooter tenantName={tenant.name} content={theme.content} templateId={theme.templateId} planId={planId} />
      </>
    );
  }

  const session = await getCustomerSession();
  const [productImages, allProducts, reviews, canReview, planId] = await Promise.all([
    getProductImages(product.id),
    listPublishedProducts(tenant.id),
    getProductReviews(product.id),
    session?.tenantId === tenant.id
      ? getReviewEligibility(product.id, tenant.id, session.email)
      : Promise.resolve(false),
    getTenantPlanId(tenant.id),
  ]);
  const theme = await getThemeForTenant(tenant.id);

  // Related products (exclude current)
  const relatedProducts = allProducts.filter((p) => p.id !== product.id).slice(0, 4);

  return (
    <>
      <StorefrontHeader tenantId={tenant.id} tenantName={tenant.name} content={theme.content} templateId={theme.templateId} planId={planId} logoUrl={theme.logoUrl} />
      <main className="flex-grow bg-surface">
        <div className="max-w-container mx-auto px-margin-mobile md:px-margin-desktop py-8 md:py-10">
          {/* Breadcrumbs */}
          <nav className="flex items-center gap-2 text-on-surface-variant font-label text-label-sm mb-8">
            <Link href="/" className="hover:text-primary transition-colors">Home</Link>
            <span className="material-symbols-outlined text-[16px]">chevron_right</span>
            <span className="text-on-surface font-medium">{product.title}</span>
          </nav>

          {/* Product Detail (Client Component for variant image switching) */}
          <ProductDetailClient
            tenantId={tenant.id}
            productSlug={product.slug}
            productTitle={product.title}
            productDescription={product.description}
            variants={product.variants}
            productImages={productImages}
            sizeGuideEnabled={product.size_guide_enabled}
            sizeGuideJson={product.size_guide_json}
            planId={planId}
            whatsappNumber={theme.whatsappNumber}
          />

          <section className="mt-16 border-t border-outline-variant/30 pt-8">
            <div className="flex flex-col gap-2 sm:flex-row sm:items-end sm:justify-between">
              <div>
                <h2 className="text-headline-md text-on-surface">Review Produk</h2>
                <p className="mt-1 text-body-md text-on-surface-variant">
                  {reviews.length > 0
                    ? `${(reviews.reduce((sum, review) => sum + review.rating, 0) / reviews.length).toFixed(1)} dari 5 · ${reviews.length} review`
                    : "Belum ada review untuk produk ini."}
                </p>
              </div>
            </div>

            {canReview && session && (
              <div className="mt-6">
                <ProductReviewForm productId={product.id} productSlug={product.slug} />
              </div>
            )}

            {!session && (
              <p className="mt-5 rounded-xl bg-surface-container-low p-4 text-body-md text-on-surface-variant">
                <Link href="/auth" className="font-semibold text-primary hover:underline">Masuk ke akun</Link>{" "}
                untuk menulis review setelah pesanan diterima.
              </p>
            )}

            <div className="mt-6 grid gap-4 md:grid-cols-2">
              {reviews.map((review) => (
                <article key={review.id} className="rounded-2xl border border-outline-variant/30 bg-surface-container-lowest p-5">
                  <div className="flex gap-0.5 text-secondary">
                    {[1, 2, 3, 4, 5].map((value) => (
                      <span
                        key={value}
                        className="material-symbols-outlined text-[18px]"
                        style={{ fontVariationSettings: value <= review.rating ? "'FILL' 1" : "'FILL' 0" }}
                      >
                        star
                      </span>
                    ))}
                  </div>
                  {review.title && <h3 className="mt-3 text-body-lg font-semibold text-on-surface">{review.title}</h3>}
                  <p className="mt-2 text-body-md leading-relaxed text-on-surface-variant">{review.comment}</p>
                  <p className="mt-4 text-label-sm text-on-surface-variant">
                    {review.customer?.name || "Pelanggan terverifikasi"} · {new Date(review.created_at).toLocaleDateString("id-ID")}
                  </p>
                </article>
              ))}
            </div>
          </section>

          {/* Related Products */}
          {relatedProducts.length > 0 && (
            <div className="mt-16 pt-8 border-t border-outline-variant/30">
              <h2 className="text-headline-md text-on-surface mb-6">Produk Lainnya</h2>
              <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-4 md:gap-6">
                {relatedProducts.map((p) => (
                  <ProductCard key={p.id} slug={p.slug} title={p.title} category={p.category?.name} imageUrl={p.imageUrl} productId={p.id} priceIdr={p.variants[0]?.price_idr ?? 0} ratingAverage={p.ratingAverage} ratingCount={p.ratingCount} soldCount={p.soldCount} planId={planId} />
                ))}
              </div>
            </div>
          )}
        </div>
      </main>
      <StorefrontFooter tenantName={tenant.name} content={theme.content} templateId={theme.templateId} planId={planId} />
    </>
  );
}
