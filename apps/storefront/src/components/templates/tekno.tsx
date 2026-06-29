// Template Tekno: Dark, clean & sharp â€” cocok untuk elektronik/gadget
// Style: dark background, grid-heavy, compact product cards

import Link from "next/link";
import { ProductCard } from "@/components/product-card";
import type { PublicProduct } from "@/lib/insforge";
import type { ContentSettings } from "@/lib/theme";

interface Props {
  tenantName: string;
  products: PublicProduct[];
  content?: ContentSettings;
}

export function TemplateTekno({ tenantName, products, content }: Props) {
  const headline = content?.hero?.headline || "Next-Gen Tech";
  const subtitle = content?.hero?.subtitle || "Temukan gadget dan elektronik terbaru dengan harga terbaik.";
  const buttonText = content?.hero?.buttonText || "Explore";
  const buttonLink = content?.hero?.buttonLink || "/shop";
  const heroImageUrl = content?.hero?.imageUrl || "";
  const featured = content?.featured ?? { enabled: true, title: "", subtitle: "", limit: 4 };
  const featuredProducts = products.slice(0, featured.limit);

  return (
    <div className="bg-[#0d1117] text-white">
      {/* Hero â€” dark, sharp edges, tech feel */}
      <section className="w-full max-w-container mx-auto px-margin-mobile md:px-margin-desktop py-8 md:py-12">
        <div className="relative w-full h-[380px] md:h-[500px] rounded-xl overflow-hidden bg-[#111827] flex items-center">
          {heroImageUrl && <img src={heroImageUrl} alt="" className="absolute inset-0 h-full w-full object-cover opacity-70" />}
          <div className="absolute inset-0 bg-gradient-to-br from-primary/15 via-transparent to-tertiary/10" />
          <div className="relative z-10 w-full md:w-1/2 p-8 md:p-16 flex flex-col gap-4">
            <div className="inline-flex items-center gap-2 bg-primary/10 backdrop-blur px-3 py-1 rounded border border-primary/20 w-fit">
              <span className="w-2 h-2 rounded-sm bg-primary animate-pulse" />
              <span className="font-label text-label-sm text-primary uppercase tracking-widest">New Tech</span>
            </div>
            <h1 className="text-display-lg-mobile md:text-display-lg text-white max-w-lg font-bold">
              {headline}
            </h1>
            <p className="text-body-lg text-white/65 max-w-md">
              {subtitle}
            </p>
            <Link href={buttonLink as never} className="bg-primary hover:bg-primary-container text-on-primary text-body-md font-semibold py-3 px-8 rounded transition-all w-fit shadow-btn-primary flex items-center gap-2 mt-2">
              {buttonText} <span className="material-symbols-outlined text-[20px]">arrow_forward</span>
            </Link>
          </div>
        </div>
      </section>

      {/* Products â€” 4 column grid, compact */}
      {featured.enabled && (
      <section className="w-full bg-[#0d1117] py-12 md:py-16">
        <div className="max-w-container mx-auto px-margin-mobile md:px-margin-desktop flex flex-col gap-10">
          <div className="flex items-end justify-between border-b border-outline-variant/30 pb-4">
            <div>
              <h2 className="text-headline-md text-white">{featured.title || "Popular Products"}</h2>
              <p className="text-body-md text-white/60 hidden md:block">{featured.subtitle || "Gadget paling diminati minggu ini."}</p>
            </div>
            <Link href="/shop" className="text-body-md text-primary font-semibold flex items-center gap-1">
              View All <span className="material-symbols-outlined text-[18px]">arrow_forward</span>
            </Link>
          </div>
          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-4 md:gap-6">
            {featuredProducts.map((p) => (
              <ProductCard key={p.id} slug={p.slug} title={p.title} category={p.category?.name} imageUrl={p.imageUrl} productId={p.id} priceIdr={p.variants[0]?.price_idr ?? 0} ratingAverage={p.ratingAverage} ratingCount={p.ratingCount} soldCount={p.soldCount} />
            ))}
          </div>
        </div>
      </section>
      )}
    </div>
  );
}

