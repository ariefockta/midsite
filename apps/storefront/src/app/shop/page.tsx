// Product search & listing page (ref: storefront_product_search_listing_lentera_home)
import Link from "next/link";
import { getTenantFromHeaders } from "@/lib/tenant";
import { fetchTenantBySubdomain, listPublishedProducts } from "@/lib/insforge";
import { StorefrontHeader } from "@/components/storefront-header";
import { StorefrontFooter } from "@/components/storefront-footer";
import { ProductCard } from "@/components/product-card";

export default async function ShopPage() {
  const { tenantId, subdomain } = await getTenantFromHeaders();
  if (!tenantId || !subdomain) return null;
  const tenant = await fetchTenantBySubdomain(subdomain);
  if (!tenant) return null;
  const products = await listPublishedProducts(tenant.id);

  return (
    <>
      <StorefrontHeader tenantId={tenant.id} tenantName={tenant.name} />
      <main className="flex-grow bg-surface">
        <div className="max-w-container mx-auto px-margin-mobile md:px-margin-desktop py-8 md:py-12">
          {/* Breadcrumbs */}
          <nav className="flex items-center gap-2 text-on-surface-variant font-label text-label-sm mb-6">
            <Link href="/" className="hover:text-primary transition-colors">Home</Link>
            <span className="material-symbols-outlined text-[16px]">chevron_right</span>
            <span className="text-on-surface font-medium">Shop</span>
          </nav>

          <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4 mb-8">
            <h1 className="text-headline-md text-on-surface">Semua Produk</h1>
            {/* Search */}
            <div className="relative w-full md:w-80">
              <span className="material-symbols-outlined absolute left-3 top-1/2 -translate-y-1/2 text-on-surface-variant text-[20px]">search</span>
              <input
                type="text"
                placeholder="Cari produk..."
                className="w-full pl-10 pr-4 py-3 rounded-full border border-outline-variant bg-surface-container-lowest text-body-md focus:outline-none focus:ring-2 focus:ring-primary focus:border-primary transition-all"
              />
            </div>
          </div>

          {/* Filter chips */}
          <div className="flex flex-wrap gap-2 mb-8">
            <button className="px-4 py-2 rounded-full bg-primary text-on-primary text-label-sm font-label font-medium">
              Semua
            </button>
            <button className="px-4 py-2 rounded-full border border-outline-variant text-label-sm font-label text-on-surface-variant hover:border-primary hover:text-primary transition-colors">
              Furniture
            </button>
            <button className="px-4 py-2 rounded-full border border-outline-variant text-label-sm font-label text-on-surface-variant hover:border-primary hover:text-primary transition-colors">
              Ceramics
            </button>
            <button className="px-4 py-2 rounded-full border border-outline-variant text-label-sm font-label text-on-surface-variant hover:border-primary hover:text-primary transition-colors">
              Textiles
            </button>
          </div>

          {/* Results count */}
          <p className="text-body-md text-on-surface-variant mb-6">
            Menampilkan {products.length} produk
          </p>

          {/* Grid */}
          {products.length === 0 ? (
            <div className="text-center py-16">
              <span className="material-symbols-outlined text-[64px] text-outline-variant/50">search_off</span>
              <p className="mt-4 text-body-lg text-on-surface-variant">Tidak ada produk ditemukan.</p>
            </div>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6 md:gap-8">
              {products.map((p) => {
                const minPrice = p.variants.length === 0 ? 0 : Math.min(...p.variants.map((v) => v.price_idr));
                return <ProductCard key={p.id} slug={p.slug} title={p.title} priceIdr={minPrice} />;
              })}
            </div>
          )}
        </div>
      </main>
      <StorefrontFooter tenantName={tenant.name} />
    </>
  );
}
