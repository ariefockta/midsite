// Template Kopi: Hero split + single-column products + warm cozy vibe
// Style: warm tones, centered, story-driven, great for F&B

import Link from "next/link";
import { formatRupiah } from "@/lib/utils";
import type { PublicProduct } from "@/lib/insforge";

interface Props {
  tenantName: string;
  products: PublicProduct[];
}

export function TemplateKopi({ tenantName, products }: Props) {
  return (
    <>
      {/* Hero — split layout */}
      <section className="max-w-container mx-auto px-margin-mobile md:px-margin-desktop py-12 md:py-20">
        <div className="grid grid-cols-1 md:grid-cols-2 gap-8 md:gap-16 items-center">
          <div className="space-y-6">
            <span className="text-label-sm font-label text-secondary uppercase tracking-widest">Est. 2024</span>
            <h1 className="text-display-lg-mobile text-on-surface leading-tight">
              Cerita di Balik Setiap Cangkir
            </h1>
            <p className="text-body-lg text-on-surface-variant leading-relaxed">
              Kami percaya kopi terbaik lahir dari proses yang penuh cerita — dari petani di dataran tinggi Nusantara hingga ke cangkir Anda.
            </p>
            <div className="flex gap-4 pt-2">
              <Link href="/shop" className="bg-primary text-on-primary text-body-md font-semibold px-8 py-4 rounded-full hover:bg-primary-container transition-all shadow-btn-primary">
                Jelajahi Menu
              </Link>
              <Link href="/faq" className="border border-outline text-on-surface text-body-md font-medium px-8 py-4 rounded-full hover:bg-surface-container transition-all">
                Cerita Kami
              </Link>
            </div>
          </div>
          <div className="aspect-square rounded-3xl bg-surface-container-high overflow-hidden">
            <div className="w-full h-full bg-gradient-to-br from-secondary/10 to-primary/5 flex items-center justify-center">
              <span className="material-symbols-outlined text-[80px] text-secondary/30">coffee</span>
            </div>
          </div>
        </div>
      </section>

      {/* Featured — single column, story cards */}
      <section className="bg-surface-container-low py-16 md:py-24">
        <div className="max-w-container mx-auto px-margin-mobile md:px-margin-desktop">
          <div className="text-center mb-12">
            <h2 className="text-headline-md text-on-surface">Pilihan Kami</h2>
            <p className="text-body-lg text-on-surface-variant mt-2 max-w-lg mx-auto">
              Setiap produk dipilih dengan hati dan disajikan dengan cerita.
            </p>
          </div>

          {products.length === 0 ? (
            <p className="text-body-lg text-on-surface-variant text-center">Belum ada produk.</p>
          ) : (
            <div className="space-y-8 max-w-2xl mx-auto">
              {products.map((p, idx) => {
                const price = p.variants[0]?.price_idr ?? 0;
                const isEven = idx % 2 === 0;
                return (
                  <Link key={p.id} href={`/p/${p.slug}`} className="group block">
                    <div className={`flex flex-col ${isEven ? "md:flex-row" : "md:flex-row-reverse"} gap-6 items-center bg-surface-container-lowest rounded-2xl p-4 md:p-6 border border-outline-variant/20 shadow-card hover:shadow-card-hover transition-all`}>
                      {/* Image */}
                      <div className="w-full md:w-48 h-48 rounded-xl bg-surface-container-high flex-shrink-0 flex items-center justify-center">
                        <span className="material-symbols-outlined text-[40px] text-outline-variant/40">image</span>
                      </div>
                      {/* Info */}
                      <div className="flex-1 space-y-3 text-center md:text-left">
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
