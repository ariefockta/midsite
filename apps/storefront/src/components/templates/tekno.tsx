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

export function TemplateTekno({ tenantName, products, content }: Props) {
  const headline = content?.hero?.headline || "Storefront modern untuk produk cepat bergerak";
  const subtitle = content?.hero?.subtitle || "Layout gelap, tajam, dan compact. Cocok untuk gadget, aksesoris, fashion streetwear, dan brand dinamis.";
  const buttonText = content?.hero?.buttonText || "Explore";
  const buttonLink = content?.hero?.buttonLink || "/shop";
  const heroImageUrl = content?.hero?.imageUrl || "";
  const featured = content?.featured ?? { enabled: true, title: "", subtitle: "", limit: 8 };
  const featuredProducts = products.slice(0, featured.limit || 8);

  return (
    <div className="bg-[#070b12] text-white">
      <section className="relative overflow-hidden px-margin-mobile py-10 md:px-margin-desktop md:py-16">
        <GridGlow />
        <div className="relative mx-auto grid max-w-container gap-8 lg:grid-cols-[1fr_0.9fr] lg:items-center">
          <div className="space-y-6">
            <span className="inline-flex items-center gap-2 rounded-full border border-cyan-400/20 bg-cyan-400/10 px-3 py-1 text-label-sm font-semibold uppercase tracking-[0.26em] text-cyan-200">
              <span className="h-2 w-2 rounded-sm bg-cyan-300" />
              {tenantName}
            </span>
            <h1 className="max-w-3xl text-display-lg-mobile font-black leading-[0.95] tracking-tight md:text-display-lg">{headline}</h1>
            <p className="max-w-xl text-body-lg leading-relaxed text-white/65">{subtitle}</p>
            <div className="flex flex-col gap-3 sm:flex-row">
              <Link href={buttonLink as never} className="inline-flex items-center justify-center gap-2 rounded-xl bg-cyan-300 px-7 py-3.5 text-body-md font-black text-[#07111f] shadow-[0_0_28px_rgba(103,232,249,0.25)] transition-all hover:bg-cyan-200">
                {buttonText}
                <span className="material-symbols-outlined text-[20px]">bolt</span>
              </Link>
              <Link href="/shop" className="inline-flex items-center justify-center rounded-xl border border-white/15 px-7 py-3.5 text-body-md font-semibold text-white transition-all hover:bg-white/10">
                All Products
              </Link>
            </div>
          </div>
          <div className="relative min-h-[360px] overflow-hidden rounded-[30px] border border-white/10 bg-[#111827] shadow-[0_30px_80px_rgba(0,0,0,0.35)]">
            {heroImageUrl ? (
              <img src={heroImageUrl} alt="" className="absolute inset-0 h-full w-full object-cover opacity-75" />
            ) : (
              <div className="absolute inset-0 bg-[radial-gradient(circle_at_25%_20%,rgba(34,211,238,0.25),transparent_34%),radial-gradient(circle_at_80%_70%,rgba(59,130,246,0.28),transparent_32%),linear-gradient(135deg,#111827,#020617)]" />
            )}
            <div className="absolute inset-0 bg-gradient-to-t from-[#070b12] via-transparent to-transparent" />
          </div>
        </div>
      </section>

      {featured.enabled && (
        <section className="border-t border-white/10 bg-[#0b111c] py-12 md:py-16">
          <div className="mx-auto max-w-container px-margin-mobile md:px-margin-desktop">
            <div className="mb-8 flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
              <div>
              <h2 className="text-headline-sm font-black text-white md:text-headline-md">{featured.title || "Produk Pilihan"}</h2>
                <p className="mt-1 text-body-md text-white/55">{featured.subtitle || "Grid compact untuk produk yang cepat dibandingkan."}</p>
              </div>
              <Link href="/shop" className="text-body-md font-bold text-cyan-300">View all</Link>
            </div>
            {featuredProducts.length === 0 ? (
              <div className="rounded-3xl border border-dashed border-white/15 p-10 text-center text-white/55">Belum ada produk yang diterbitkan.</div>
            ) : (
              <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 md:gap-4 lg:grid-cols-4">
                {featuredProducts.map((product) => (
                  <TechProduct key={product.id} product={product} />
                ))}
              </div>
            )}
          </div>
        </section>
      )}
    </div>
  );
}

function TechProduct({ product }: { product: PublicProduct }) {
  const price = product.variants[0]?.price_idr ?? 0;
  return (
    <Link href={`/p/${product.slug}`} className="group overflow-hidden rounded-2xl border border-white/10 bg-white/[0.04] p-2 transition-all hover:-translate-y-1 hover:border-cyan-300/50 hover:bg-white/[0.07]">
      <div className="aspect-square overflow-hidden rounded-xl bg-[#111827]">
        {product.imageUrl ? <img src={product.imageUrl} alt={product.title} className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-105" /> : <Placeholder />}
      </div>
      <div className="p-2">
        <p className="line-clamp-2 text-body-sm font-bold text-white">{product.title}</p>
        <p className="mt-1 text-body-sm font-black text-cyan-300">{formatRupiah(price)}</p>
      </div>
    </Link>
  );
}

function Placeholder() {
  return <div className="flex h-full w-full items-center justify-center"><span className="material-symbols-outlined text-[42px] text-cyan-300/35">memory</span></div>;
}

function GridGlow() {
  return (
    <div className="pointer-events-none absolute inset-0 overflow-hidden">
      <div className="absolute left-1/2 top-0 h-72 w-72 -translate-x-1/2 rounded-full bg-cyan-400/10 blur-3xl" />
      <div className="absolute inset-0 opacity-[0.14] [background-image:linear-gradient(rgba(255,255,255,.18)_1px,transparent_1px),linear-gradient(90deg,rgba(255,255,255,.18)_1px,transparent_1px)] [background-size:48px_48px]" />
    </div>
  );
}
