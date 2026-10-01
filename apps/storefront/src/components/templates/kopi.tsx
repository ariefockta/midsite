import Link from "next/link";
import { formatRupiah } from "@/lib/utils";
import type { PublicProduct } from "@/lib/insforge";
import type { ContentSettings } from "@/lib/theme";

interface Props {
  tenantName: string;
  products: PublicProduct[];
  content?: ContentSettings;
  planId?: string;
}

export function TemplateKopi({ tenantName, products, content }: Props) {
  const headline = content?.hero?.headline || "Koleksi hangat dengan cerita";
  const subtitle = content?.hero?.subtitle || "Template boutique untuk brand yang ingin terasa personal, elegan, dan premium.";
  const buttonText = content?.hero?.buttonText || "Lihat Koleksi";
  const buttonLink = content?.hero?.buttonLink || "/shop";
  const heroImageUrl = content?.hero?.imageUrl || "";
  const featured = content?.featured ?? { enabled: true, title: "", subtitle: "", limit: 4 };
  const featuredProducts = products.slice(0, featured.limit || 4);
  const heroProduct = featuredProducts[0];

  return (
    <div className="bg-[#fbf5ee] text-[#2c170d]">
      <section className="mx-auto grid max-w-container gap-8 px-margin-mobile py-10 md:px-margin-desktop md:py-16 lg:grid-cols-[0.85fr_1.15fr] lg:items-center">
        <div className="order-2 space-y-6 lg:order-1">
          <p className="text-label-sm font-semibold uppercase tracking-[0.32em] text-[#9a623b]">{tenantName}</p>
          <h1 className="text-display-lg-mobile leading-tight md:text-display-lg">{headline}</h1>
          <p className="max-w-xl text-body-lg leading-relaxed text-[#6b4a36]">{subtitle}</p>
          <div className="flex flex-col gap-3 sm:flex-row">
            <Link href={buttonLink as never} className="inline-flex items-center justify-center rounded-full bg-[#4a2c1a] px-8 py-4 text-body-md font-semibold text-white shadow-card transition-all hover:bg-[#5d3721]">
              {buttonText}
            </Link>
          </div>
        </div>
        <div className="order-1 grid gap-4 lg:order-2 lg:grid-cols-[1fr_180px]">
          <div className="relative min-h-[360px] overflow-hidden rounded-[36px] bg-[#4a2c1a] shadow-hero">
            {heroImageUrl ? (
              <img src={heroImageUrl} alt="" className="absolute inset-0 h-full w-full object-cover opacity-90" />
            ) : (
              <div className="absolute inset-0 bg-[radial-gradient(circle_at_30%_20%,rgba(183,121,70,0.45),transparent_38%),linear-gradient(135deg,#4a2c1a,#1d1009)]" />
            )}
            {heroProduct && <div className="absolute inset-x-5 bottom-5 rounded-3xl bg-white/90 p-5 backdrop-blur">
              <p className="mt-1 text-title-lg font-bold">{heroProduct?.title || "Produk unggulan toko Anda"}</p>
            </div>}
          </div>
          <div className="hidden flex-col gap-4 lg:flex">
            <div className="flex-1 rounded-[28px] bg-[#ead6c5] p-5"><span className="material-symbols-outlined text-[34px] text-[#4a2c1a]">auto_awesome</span></div>
            <div className="flex-1 rounded-[28px] bg-white p-5 shadow-sm"><span className="material-symbols-outlined text-[34px] text-[#b77946]">favorite</span></div>
          </div>
        </div>
      </section>

      {featured.enabled && (
        <section className="px-margin-mobile pb-14 md:px-margin-desktop md:pb-20">
          <div className="mx-auto max-w-container rounded-[36px] bg-white px-5 py-8 shadow-sm sm:px-8 md:px-10">
            <div className="mb-8 max-w-2xl">
              <p className="text-label-sm font-semibold uppercase tracking-[0.28em] text-[#9a623b]">Pilihan boutique</p>
              <h2 className="mt-2 text-headline-sm text-[#2c170d] md:text-headline-md">{featured.title || "Dikurasi untuk Anda"}</h2>
              <p className="mt-2 text-body-md text-[#6b4a36]">{featured.subtitle || "Produk ditampilkan seperti kartu cerita agar brand terasa lebih premium."}</p>
            </div>
            {featuredProducts.length === 0 ? (
              <div className="rounded-3xl border border-dashed border-[#4a2c1a]/20 p-10 text-center text-[#6b4a36]">Belum ada produk yang diterbitkan.</div>
            ) : (
              <div className="grid gap-5 md:grid-cols-2">
                {featuredProducts.map((product, index) => (
                  <StoryProduct key={product.id} product={product} index={index} />
                ))}
              </div>
            )}
          </div>
        </section>
      )}
    </div>
  );
}

function StoryProduct({ product, index }: { product: PublicProduct; index: number }) {
  const price = product.variants[0]?.price_idr ?? 0;
  return (
    <Link href={`/p/${product.slug}`} className="group grid overflow-hidden rounded-[28px] border border-[#4a2c1a]/10 bg-[#fbf5ee] transition-all hover:-translate-y-1 hover:shadow-card sm:grid-cols-[170px_1fr]">
      <div className="aspect-[4/3] bg-[#ead6c5] sm:aspect-auto">
        {product.imageUrl ? <img src={product.imageUrl} alt={product.title} className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-105" /> : <Placeholder />}
      </div>
      <div className="flex flex-col justify-between gap-4 p-5">
        <div>
          <p className="text-label-sm uppercase tracking-widest text-[#9a623b]">No. {String(index + 1).padStart(2, "0")}</p>
          <h3 className="mt-2 line-clamp-2 text-title-lg font-bold text-[#2c170d]">{product.title}</h3>
          <p className="mt-2 line-clamp-2 text-body-sm text-[#6b4a36]">{product.description || "Detail produk ditampilkan dengan gaya editorial."}</p>
        </div>
        <p className="text-body-lg font-bold text-[#4a2c1a]">{formatRupiah(price)}</p>
      </div>
    </Link>
  );
}

function Placeholder() {
  return <div className="flex h-full w-full items-center justify-center"><span className="material-symbols-outlined text-[42px] text-[#4a2c1a]/35">local_cafe</span></div>;
}
