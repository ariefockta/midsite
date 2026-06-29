// Template Alam: Natural & organic â€” cocok untuk beauty, skincare, organic products
// Style: soft earthy tones, rounded shapes, organic feel

import Link from "next/link";
import { ProductCard } from "@/components/product-card";
import type { PublicProduct } from "@/lib/insforge";
import type { ContentSettings } from "@/lib/theme";

interface Props {
  tenantName: string;
  products: PublicProduct[];
  content?: ContentSettings;
}

export function TemplateAlam({ tenantName, products, content }: Props) {
  const headline = content?.hero?.headline || "Kecantikan Alami";
  const subtitle = content?.hero?.subtitle || "Produk perawatan dengan bahan organik pilihan, ramah lingkungan dan lembut untuk kulit.";
  const buttonText = content?.hero?.buttonText || "Jelajahi";
  const buttonLink = content?.hero?.buttonLink || "/shop";
  const heroImageUrl = content?.hero?.imageUrl || "";
  const featured = content?.featured ?? { enabled: true, title: "", subtitle: "", limit: 3 };
  const featuredProducts = products.slice(0, featured.limit);

  return (
    <>
      {/* Hero â€” soft, centered, organic shapes */}
      <section className="w-full max-w-container mx-auto px-margin-mobile md:px-margin-desktop py-10 md:py-14 text-center">
        <div className="relative w-full overflow-hidden rounded-3xl bg-[#fefcf7] flex flex-col items-center justify-center px-8 py-14">
          <div className="relative z-10 flex flex-col items-center gap-5 px-8 max-w-lg">
            <div className="w-32 h-32 md:w-40 md:h-40 rounded-full bg-primary/10 flex items-center justify-center overflow-hidden border-2 border-dashed border-primary/30">
              {heroImageUrl ? (
                <img src={heroImageUrl} alt="" className="h-full w-full object-cover" />
              ) : (
                <span className="material-symbols-outlined text-[32px] text-primary">eco</span>
              )}
            </div>
            <h1 className="text-display-lg-mobile md:text-display-lg text-on-surface">
              {headline}
            </h1>
            <p className="text-body-lg text-on-surface-variant max-w-md">
              {subtitle}
            </p>
            <Link href={buttonLink as never} className="bg-primary hover:bg-primary-container text-on-primary text-body-md font-semibold py-4 px-10 rounded-full transition-all shadow-btn-primary flex items-center gap-2">
              {buttonText} <span className="material-symbols-outlined text-[20px]">arrow_forward</span>
            </Link>
          </div>
        </div>
      </section>

      {/* Products â€” 2 column, spacious, rounded */}
      {featured.enabled && (
      <section className="w-full bg-[#fefcf7] py-10 md:py-14">
        <div className="max-w-container mx-auto px-margin-mobile md:px-margin-desktop flex flex-col gap-10">
          <div className="text-center">
            <h2 className="text-headline-md text-on-surface">{featured.title || "Produk Pilihan"}</h2>
            <p className="text-body-md text-on-surface-variant mt-2">{featured.subtitle || "Dipilih dengan hati, dibuat dengan cinta."}</p>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-6 md:gap-8">
            {featuredProducts.map((p) => (
              <ProductCard key={p.id} slug={p.slug} title={p.title} category={p.category?.name} imageUrl={p.imageUrl} productId={p.id} priceIdr={p.variants[0]?.price_idr ?? 0} ratingAverage={p.ratingAverage} ratingCount={p.ratingCount} soldCount={p.soldCount} />
            ))}
          </div>
          <div className="text-center">
            <Link href="/shop" className="text-body-md text-primary font-semibold inline-flex items-center gap-1 hover:underline">
              Lihat Semua Produk <span className="material-symbols-outlined text-[18px]">arrow_forward</span>
            </Link>
          </div>
        </div>
      </section>
      )}
    </>
  );
}

