import Link from "next/link";
import { ProductCard } from "@/components/product-card";
import type { PublicProduct } from "@/lib/insforge";
import type { ContentSettings } from "@/lib/theme";

interface Props {
  tenantName: string;
  products: PublicProduct[];
  content?: ContentSettings;
  planId?: string;
}

export function TempleteLentera({ tenantName, products, content, planId }: Props) {
  const headline = content?.hero?.headline || "Belanja lebih mudah di toko Anda";
  const subtitle = content?.hero?.subtitle || "Katalog rapi, checkout cepat, dan pengalaman belanja yang bersih untuk pelanggan modern.";
  const buttonText = content?.hero?.buttonText || "Belanja Sekarang";
  const buttonLink = content?.hero?.buttonLink || "/shop";
  const heroImageUrl = content?.hero?.imageUrl || "";
  const featured = content?.featured ?? { enabled: true, title: "", subtitle: "", limit: 3 };
  const featuredProducts = products.slice(0, featured.limit || 3);

  return (
    <>
      <section className="w-full px-margin-mobile py-8 md:px-margin-desktop md:py-12">
        <div className="mx-auto grid max-w-container overflow-hidden rounded-[32px] border border-outline-variant/20 bg-surface-container-lowest shadow-hero lg:grid-cols-[1.05fr_0.95fr]">
          <div className="order-2 flex flex-col justify-center gap-6 p-7 sm:p-10 lg:order-1 lg:p-14">
            <div className="space-y-4">
              <h1 className="max-w-xl text-display-lg-mobile text-on-surface md:text-display-lg">{headline}</h1>
              <p className="max-w-lg text-body-lg leading-relaxed text-on-surface-variant">{subtitle}</p>
            </div>
            <div className="flex flex-col gap-3 sm:flex-row">
              <Link href={buttonLink as never} className="inline-flex items-center justify-center gap-2 rounded-full bg-primary px-7 py-3.5 text-body-md font-semibold text-on-primary shadow-btn-primary transition-all hover:bg-primary-container">
                {buttonText}
                <span className="material-symbols-outlined text-[20px]">arrow_forward</span>
              </Link>
            </div>
          </div>
          <div className="relative order-1 min-h-[320px] bg-gradient-to-br from-primary/10 via-surface-container to-secondary/10 lg:order-2 lg:min-h-[560px]">
            {heroImageUrl ? (
              <img src={heroImageUrl} alt="" className="absolute inset-0 h-full w-full object-cover" />
            ) : (
              <div className="absolute inset-8 rounded-[28px] border border-white/50 bg-white/40 shadow-card backdrop-blur">
                <div className="grid h-full grid-rows-[1fr_auto] gap-4 p-5">
                  <div className="rounded-[24px] bg-primary/10" />
                  <div className="grid grid-cols-3 gap-3">
                    <div className="h-20 rounded-2xl bg-secondary/15" />
                    <div className="h-20 rounded-2xl bg-primary/15" />
                    <div className="h-20 rounded-2xl bg-tertiary/15" />
                  </div>
                </div>
              </div>
            )}
          </div>
        </div>
      </section>

      {featured.enabled && (
        <section className="w-full bg-surface-container-low py-14 md:py-20">
          <div className="mx-auto flex max-w-container flex-col gap-8 px-margin-mobile md:px-margin-desktop">
            <div className="flex flex-col gap-3 border-b border-outline-variant/30 pb-5 sm:flex-row sm:items-end sm:justify-between">
              <div>
                <h2 className="text-headline-sm text-on-surface md:text-headline-md">{featured.title || "Produk Pilihan"}</h2>
                <p className="mt-1 text-body-md text-on-surface-variant">{featured.subtitle || "Pilihan utama dari katalog toko."}</p>
              </div>
              <Link href="/shop" className="inline-flex items-center gap-1 text-body-md font-semibold text-primary">
                Lihat semua <span className="material-symbols-outlined text-[18px]">arrow_forward</span>
              </Link>
            </div>
            {featuredProducts.length === 0 ? (
              <EmptyState />
            ) : (
              <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3">
                {featuredProducts.map((product) => (
                  <ProductCard key={product.id} slug={product.slug} title={product.title} category={product.category?.name} imageUrl={product.imageUrl} productId={product.id} priceIdr={product.variants[0]?.price_idr ?? 0} ratingAverage={product.ratingAverage} ratingCount={product.ratingCount} soldCount={product.soldCount} planId={planId} />
                ))}
              </div>
            )}
          </div>
        </section>
      )}
    </>
  );
}

function EmptyState() {
  return (
    <div className="rounded-3xl border border-dashed border-outline-variant bg-surface-container-lowest px-6 py-12 text-center text-on-surface-variant">
      <span className="material-symbols-outlined text-[44px]">inventory_2</span>
      <p className="mt-2 text-body-md">Belum ada produk yang diterbitkan.</p>
    </div>
  );
}
