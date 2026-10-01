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

export function TemplateAlam({ tenantName, products, content, planId }: Props) {
  const headline = content?.hero?.headline || "Natural, lembut, dan terpercaya";
  const subtitle = content?.hero?.subtitle || "Template organik dengan ruang napas luas, warna lembut, dan bentuk rounded untuk brand natural.";
  const buttonText = content?.hero?.buttonText || "Jelajahi";
  const buttonLink = content?.hero?.buttonLink || "/shop";
  const heroImageUrl = content?.hero?.imageUrl || "";
  const featured = content?.featured ?? { enabled: true, title: "", subtitle: "", limit: 4 };
  const featuredProducts = products.slice(0, featured.limit || 4);

  return (
    <div className="bg-[#f5fbf4]">
      <section className="px-margin-mobile py-10 md:px-margin-desktop md:py-16">
        <div className="relative mx-auto max-w-container overflow-hidden rounded-[40px] bg-[#e7f3e2] px-6 py-12 text-center sm:px-10 md:py-16">
          <LeafShape className="-left-16 -top-16 bg-[#8fbf68]/25" />
          <LeafShape className="-bottom-20 right-0 bg-[#2f7d32]/12" />
          <div className="relative z-10 mx-auto flex max-w-3xl flex-col items-center gap-6">
            <div className="flex h-32 w-32 items-center justify-center overflow-hidden rounded-full border-8 border-white bg-white shadow-card md:h-40 md:w-40">
              {heroImageUrl ? <img src={heroImageUrl} alt="" className="h-full w-full object-cover" /> : <span className="material-symbols-outlined text-[48px] text-[#2f7d32]">eco</span>}
            </div>
            <p className="text-label-sm font-semibold uppercase tracking-[0.28em] text-[#2f7d32]">{tenantName}</p>
            <h1 className="text-display-lg-mobile text-[#173d19] md:text-display-lg">{headline}</h1>
            <p className="max-w-xl text-body-lg leading-relaxed text-[#456447]">{subtitle}</p>
            <Link href={buttonLink as never} className="inline-flex items-center gap-2 rounded-full bg-[#2f7d32] px-8 py-4 text-body-md font-semibold text-white shadow-card transition-all hover:bg-[#266729]">
              {buttonText}
              <span className="material-symbols-outlined text-[20px]">arrow_forward</span>
            </Link>
          </div>
        </div>
      </section>

      {featured.enabled && (
        <section className="bg-[#fffef8] py-12 md:py-18">
          <div className="mx-auto max-w-container px-margin-mobile md:px-margin-desktop">
            <div className="mx-auto mb-9 max-w-2xl text-center">
              <h2 className="mt-2 text-headline-sm text-[#173d19] md:text-headline-md">{featured.title || "Produk Pilihan"}</h2>
              <p className="mt-2 text-body-md text-[#456447]">{featured.subtitle || "Tampilan lembut untuk produk natural, beauty, makanan sehat, dan lifestyle."}</p>
            </div>
            {featuredProducts.length === 0 ? (
              <div className="rounded-[32px] border border-dashed border-[#2f7d32]/20 bg-[#f5fbf4] p-10 text-center text-[#456447]">Belum ada produk yang diterbitkan.</div>
            ) : (
              <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-4">
                {featuredProducts.map((product) => (
                  <div key={product.id} className="[&>div]:rounded-[28px] [&>div]:border-[#2f7d32]/10 [&>div]:shadow-sm">
                    <ProductCard slug={product.slug} title={product.title} category={product.category?.name} imageUrl={product.imageUrl} productId={product.id} priceIdr={product.variants[0]?.price_idr ?? 0} ratingAverage={product.ratingAverage} ratingCount={product.ratingCount} soldCount={product.soldCount} planId={planId} />
                  </div>
                ))}
              </div>
            )}
            <div className="mt-9 text-center">
              <Link href="/shop" className="inline-flex items-center gap-1 text-body-md font-semibold text-[#2f7d32] hover:underline">
                Lihat semua produk <span className="material-symbols-outlined text-[18px]">arrow_forward</span>
              </Link>
            </div>
          </div>
        </section>
      )}
    </div>
  );
}

function LeafShape({ className }: { className: string }) {
  return <div className={`absolute h-64 w-64 rounded-[68%_32%_66%_34%/42%_58%_42%_58%] ${className}`} />;
}
