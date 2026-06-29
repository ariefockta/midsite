// Template Lentera: Hero besar + bento grid + 3-column product cards
// Style: minimalis modern, clean, spacious

import Link from "next/link";
import { ProductCard } from "@/components/product-card";
import type { PublicProduct } from "@/lib/insforge";
import type { ContentSettings } from "@/lib/theme";

interface Props {
  tenantName: string;
  products: PublicProduct[];
  content?: ContentSettings;
}

export function TempleteLentera({ tenantName, products, content }: Props) {
  const headline = content?.hero?.headline || "Terangi Rumah Anda";
  const subtitle = content?.hero?.subtitle || "Temukan koleksi home essentials yang memadukan kerajinan Nusantara dengan desain minimalis modern.";
  const buttonText = content?.hero?.buttonText || "Shop Now";
  const buttonLink = content?.hero?.buttonLink || "/shop";
  const heroImageUrl = content?.hero?.imageUrl || "";
  const featured = content?.featured ?? { enabled: true, title: "", subtitle: "", limit: 3 };
  const featuredProducts = products.slice(0, featured.limit);

  return (
    <>
      {/* Hero â€” large, gradient overlay */}
      <section className="w-full max-w-container mx-auto px-margin-mobile md:px-margin-desktop py-8 md:py-12">
        <div className="relative w-full h-[400px] md:h-[550px] rounded-2xl overflow-hidden shadow-hero bg-surface-container-low group flex items-end md:items-center">
          {heroImageUrl && <img src={heroImageUrl} alt="" className="absolute inset-0 h-full w-full object-cover" />}
          <div className="absolute inset-0 bg-gradient-to-br from-primary/10 to-tertiary/5" />
          <div className="absolute inset-0 bg-gradient-to-t md:bg-gradient-to-r from-background/90 via-background/40 to-transparent" />
          <div className="relative z-10 w-full md:w-1/2 p-8 md:p-16 flex flex-col gap-5">
            <div className="inline-flex items-center gap-2 bg-surface-container-lowest/80 backdrop-blur-md px-3 py-1 rounded-full border border-outline-variant/30 w-fit">
              <span className="w-2 h-2 rounded-full bg-tertiary-container animate-pulse" />
              <span className="font-label text-label-sm text-on-surface-variant uppercase tracking-wider">New Arrival</span>
            </div>
            <h1 className="text-display-lg-mobile md:text-display-lg text-on-surface max-w-lg">
              {headline}
            </h1>
            <p className="text-body-lg text-on-surface-variant max-w-md">
              {subtitle}
            </p>
            <Link href={buttonLink as never} className="bg-primary hover:bg-primary-container text-on-primary text-body-md font-semibold py-4 px-8 rounded-full transition-all w-fit shadow-btn-primary hover:shadow-btn-primary-hover flex items-center gap-2 mt-2">
              {buttonText} <span className="material-symbols-outlined text-[20px]">arrow_forward</span>
            </Link>
          </div>
        </div>
      </section>

      {/* Products â€” 3 column grid */}
      {featured.enabled && (
      <section className="w-full bg-surface-container-low py-16 md:py-24">
        <div className="max-w-container mx-auto px-margin-mobile md:px-margin-desktop flex flex-col gap-10">
          <div className="flex items-end justify-between border-b border-outline-variant/30 pb-4">
            <div>
              <h2 className="text-headline-md text-on-surface">{featured.title || "Best Sellers"}</h2>
              <p className="text-body-md text-on-surface-variant hidden md:block">{featured.subtitle || "Produk terlaris pilihan komunitas."}</p>
            </div>
            <Link href="/shop" className="text-body-md text-primary font-semibold flex items-center gap-1">
              View All <span className="material-symbols-outlined text-[18px]">arrow_forward</span>
            </Link>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6 md:gap-8">
            {featuredProducts.map((p) => (
              <ProductCard key={p.id} slug={p.slug} title={p.title} category={p.category?.name} imageUrl={p.imageUrl} productId={p.id} priceIdr={p.variants[0]?.price_idr ?? 0} ratingAverage={p.ratingAverage} ratingCount={p.ratingCount} soldCount={p.soldCount} />
            ))}
          </div>
        </div>
      </section>
      )}
    </>
  );
}

