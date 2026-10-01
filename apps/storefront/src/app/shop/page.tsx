// Product search & listing page (ref: storefront_product_search_listing_lentera_home)
import Link from "next/link";
import { getTenantFromHeaders } from "@/lib/tenant";
import { fetchTenantBySubdomain, listPublishedProducts } from "@/lib/insforge";
import { StorefrontHeader } from "@/components/storefront-header";
import { StorefrontFooter } from "@/components/storefront-footer";
import { ProductCard } from "@/components/product-card";
import { getThemeForTenant } from "@/lib/theme";
import { getTenantPlanId } from "@/lib/tenant-plan";

interface Props {
  searchParams: Promise<{ q?: string; category?: string }>;
}

export default async function ShopPage({ searchParams }: Props) {
  const { tenantId, subdomain } = await getTenantFromHeaders();
  if (!tenantId || !subdomain) return null;
  const tenant = await fetchTenantBySubdomain(subdomain);
  if (!tenant) return null;
  const params = await searchParams;
  const products = await listPublishedProducts(tenant.id);
  const theme = await getThemeForTenant(tenant.id);
  const planId = await getTenantPlanId(tenant.id);
  const categories = Array.from(
    new Map(
      products
        .map((product) => product.category)
        .filter((category): category is { name: string; slug: string } => Boolean(category))
        .map((category) => [category.slug, category]),
    ).values(),
  );

  const selectedCategory = params.category || null;
  const searchQuery = params.q?.toLowerCase().trim() || null;

  let filteredProducts = products;
  if (selectedCategory) {
    filteredProducts = filteredProducts.filter((p) => p.category?.slug === selectedCategory);
  }
  if (searchQuery) {
    filteredProducts = filteredProducts.filter(
      (p) => p.title.toLowerCase().includes(searchQuery),
    );
  }

  return (
    <>
      <StorefrontHeader tenantId={tenant.id} tenantName={tenant.name} content={theme.content} templateId={theme.templateId} planId={planId} logoUrl={theme.logoUrl} />
      <main className="flex-grow bg-surface">
        <div className="max-w-container mx-auto px-margin-mobile md:px-margin-desktop py-8 md:py-12">
          {/* Breadcrumbs */}
          <nav className="flex items-center gap-2 text-on-surface-variant font-label text-label-sm mb-6">
            <Link href="/" className="hover:text-primary transition-colors">Home</Link>
            <span className="material-symbols-outlined text-[16px]">chevron_right</span>
            <span className="text-on-surface font-medium">Shop</span>
          </nav>

          <form method="GET" action="/shop" className="flex flex-col md:flex-row md:items-center md:justify-between gap-4 mb-8">
            <h1 className="text-headline-md text-on-surface">Semua Produk</h1>
            <div className="relative w-full md:w-80">
              <span className="material-symbols-outlined absolute left-3 top-1/2 -translate-y-1/2 text-on-surface-variant text-[20px]">search</span>
              <input
                type="text"
                name="q"
                defaultValue={searchQuery || ""}
                placeholder="Cari produk..."
                className="w-full pl-10 pr-4 py-3 rounded-full border border-outline-variant bg-surface-container-lowest text-body-md focus:outline-none focus:ring-2 focus:ring-primary focus:border-primary transition-all"
              />
            </div>
          </form>

          {/* Filter chips */}
          <div className="-mx-margin-mobile mb-7 flex gap-2 overflow-x-auto px-margin-mobile pb-2 md:mx-0 md:flex-wrap md:overflow-visible md:px-0">
            <Link
              href={searchQuery ? `/shop?q=${encodeURIComponent(searchQuery)}` : "/shop"}
              className={`px-4 py-2 rounded-full text-label-sm font-label font-medium transition-colors ${
                !selectedCategory ? "bg-primary text-on-primary" : "border border-outline-variant text-on-surface-variant hover:border-primary hover:text-primary"
              }`}
              aria-current={!selectedCategory ? "page" : undefined}
            >
              Semua
            </Link>
            {categories.map((category) => (
              <Link
                key={category.slug}
                href={`/shop?category=${encodeURIComponent(category.slug)}${searchQuery ? `&q=${encodeURIComponent(searchQuery)}` : ""}`}
                className={`shrink-0 px-4 py-2 rounded-full text-label-sm font-label font-medium transition-colors ${
                  selectedCategory === category.slug ? "bg-primary text-on-primary" : "border border-outline-variant text-on-surface-variant hover:border-primary hover:text-primary"
                }`}
                aria-current={selectedCategory === category.slug ? "page" : undefined}
              >
                {category.name}
              </Link>
            ))}
          </div>

          {/* Results count */}
          <p className="text-body-md text-on-surface-variant mb-6">
            Menampilkan {filteredProducts.length} produk
            {selectedCategory && <> · Kategori: {categories.find((c) => c.slug === selectedCategory)?.name}</>}
            {searchQuery && <> · Pencarian: &quot;{params.q}&quot;</>}
          </p>

          {/* Grid */}
          {filteredProducts.length === 0 ? (
            <div className="text-center py-16">
              <span className="material-symbols-outlined text-[64px] text-outline-variant/50">search_off</span>
              <p className="mt-4 text-body-lg text-on-surface-variant">Tidak ada produk ditemukan.</p>
            </div>
          ) : (
            <div className="grid grid-cols-2 lg:grid-cols-3 gap-3 sm:gap-6 md:gap-8">
              {filteredProducts.map((p) => {
                const minPrice = p.variants.length === 0 ? 0 : Math.min(...p.variants.map((v) => v.price_idr));
                return (
                  <ProductCard
                    key={p.id}
                    slug={p.slug}
                    title={p.title}
                    category={p.category?.name}
                    imageUrl={p.imageUrl}
                    productId={p.id}
                    priceIdr={minPrice}
                    ratingAverage={p.ratingAverage}
                    ratingCount={p.ratingCount}
                    soldCount={p.soldCount}
                    planId={planId}
                  />
                );
              })}
            </div>
          )}
        </div>
      </main>
      <StorefrontFooter tenantName={tenant.name} content={theme.content} templateId={theme.templateId} planId={planId} />
    </>
  );
}
