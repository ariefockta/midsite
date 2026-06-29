// Template Kopi: Hero split + single-column products + warm cozy vibe
// Style: warm tones, centered, story-driven, great for F&B

import Link from "next/link";
import { formatRupiah } from "@/lib/utils";
import type { PublicProduct } from "@/lib/insforge";
import type { ContentSettings } from "@/lib/theme";

interface Props {
  tenantName: string;
  products: PublicProduct[];
  content?: ContentSettings;
}

export function TemplateKopi({ tenantName, products, content }: Props) {
  const headline = content?.hero?.headline || "Cerita di Balik Setiap Cangkir";
  const subtitle = content?.hero?.subtitle || "Kami percaya kopi terbaik lahir dari proses yang penuh cerita — dari petani di dataran tinggi Nusantara hingga ke cangkir Anda.";
  const buttonText = content?.hero?.buttonText || "Jelajahi Menu";
  const buttonLink = content?.hero?.buttonLink || "/shop";
  const heroImageUrl = content?.hero?.imageUrl || "";
  const featured = content?.featured ?? { enabled: true, title: "", subtitle: "", limit: 3 };
  const featuredProducts = products.slice(0, featured.limit);

  return (
    <>
      {/* Hero â€” split layout */}
      <section className="max-w-container mx-auto px-margin-mobile md:px-margin-desktop py-10 md:py-14">
        <div className="grid grid-cols-1 md:grid-cols-5 gap-8 items-center">
          <div className="space-y-6">
            <div className="h-1.5 w-16 rounded-full bg-secondary" />
            <h1 className="text-display-lg-mobile text-on-surface leading-tight">
              {headline}
            </h1>
            <p className="text-body-lg text-on-surface-variant leading-relaxed">
              {subtitle}
            </p>
            <div className="flex gap-4 pt-2">
              <Link href={buttonLink as never} className="bg-primary text-on-primary text-body-md font-semibold px-8 py-4 rounded-full hover:bg-primary-container transition-all shadow-btn-primary">
                {buttonText}
              </Link>
              <Link href="/faq" className="border border-outline text-on-surface text-body-md font-medium px-8 py-4 rounded-full hover:bg-surface-container transition-all">
                Cerita Kami
              </Link>
            </div>
          </div>
          <div className="md:col-span-2 aspect-square rounded-[28px] bg-surface-container-high overflow-hidden border border-secondary/20">
            {heroImageUrl ? (
              <img src={heroImageUrl} alt="" className="h-full w-full object-cover" />
            ) : (
            <div className="w-full h-full bg-gradient-to-br from-secondary/10 to-primary/5 flex items-center justify-center">
              <span className="material-symbols-outlined text-[80px] text-secondary/30">coffee</span>
            </div>
            )}
          </div>
        </div>
      </section>

      {/* Featured â€” single column, story cards */}
      {featured.enabled && (
      <section className="px-margin-mobile md:px-margin-desktop pb-12">
        <div className="max-w-container mx-auto px-margin-mobile md:px-margin-desktop">
          <div className="text-center mb-12">
            <h2 className="text-headline-md text-on-surface">{featured.title || "Pilihan Kami"}</h2>
            <p className="text-body-lg text-on-surface-variant mt-2 max-w-lg mx-auto">
              {featured.subtitle || "Setiap produk dipilih dengan hati dan disajikan dengan cerita."}
            </p>
          </div>

          {featuredProducts.length === 0 ? (
            <p className="text-body-lg text-on-surface-variant text-center">Belum ada produk.</p>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4 max-w-4xl mx-auto">
              {featuredProducts.map((p) => {
                const price = p.variants[0]?.price_idr ?? 0;
                return (
                  <Link key={p.id} href={`/p/${p.slug}`} className="group block">
                    <div className="overflow-hidden bg-surface-container-lowest rounded-2xl border border-outline-variant/20 shadow-card hover:shadow-card-hover transition-all">
                      {/* Image */}
                      <div className="aspect-[4/3] bg-surface-container-high flex items-center justify-center overflow-hidden">
                        {p.imageUrl ? (
                          <img src={p.imageUrl} alt={p.title} className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-105" />
                        ) : (
                          <span className="material-symbols-outlined text-[40px] text-outline-variant/40">image</span>
                        )}
                      </div>
                      {/* Info */}
                      <div className="space-y-3 p-4">
                        <h3 className="text-title-lg text-on-surface group-hover:text-primary transition-colors">{p.title}</h3>
                        <p className="text-body-md text-on-surface-variant line-clamp-2">
                          {p.description || "Deskripsi produk akan muncul di sini."}
                        </p>
                        <p className="text-body-lg text-secondary font-bold">{formatRupiah(price)}</p>
                      </div>
                    </div>
                  </Link>
                );
              })}
            </div>
          )}
        </div>
      </section>
      )}

      {/* CTA */}
      <section className="py-16 md:py-20 text-center px-margin-mobile">
        <div className="max-w-lg mx-auto space-y-6">
          <span className="material-symbols-outlined text-[48px] text-secondary">favorite</span>
          <h2 className="text-headline-md text-on-surface">Dibuat dengan Cinta</h2>
          <p className="text-body-lg text-on-surface-variant">
            Setiap pembelian mendukung petani dan pengrajin lokal Indonesia.
          </p>
          <Link href="/shop" className="inline-flex bg-primary text-on-primary text-body-md font-semibold px-8 py-3.5 rounded-full hover:bg-primary-container transition-all shadow-card">
            Lihat Semua Produk
          </Link>
        </div>
      </section>
    </>
  );
}

