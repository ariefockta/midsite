// Template Nusantara: Full-width banner + sidebar kategori + 2-column products
// Style: tradisional kontemporer, warm, editorial

import Link from "next/link";
import { formatRupiah } from "@/lib/utils";
import type { PublicProduct } from "@/lib/insforge";

interface Props {
  tenantName: string;
  products: PublicProduct[];
}

export function TemplateNusantara({ tenantName, products }: Props) {
  return (
    <>
      {/* Full-width banner */}
      <section className="w-full bg-primary">
        <div className="max-w-container mx-auto px-margin-mobile md:px-margin-desktop py-16 md:py-24 text-center">
          <p className="text-label-sm font-label text-on-primary/70 uppercase tracking-widest mb-4">Koleksi Terbaru</p>
          <h1 className="text-display-lg-mobile md:text-display-lg text-on-primary max-w-3xl mx-auto">
            Keindahan Nusantara dalam Setiap Detail
          </h1>
          <p className="text-body-lg text-on-primary/80 max-w-xl mx-auto mt-4">
            Produk kerajinan tangan dari pengrajin lokal terbaik Indonesia.
          </p>
          <div className="flex gap-4 justify-center mt-8">
            <Link href="/shop" className="bg-on-primary text-primary text-body-md font-semibold px-8 py-3.5 rounded-full hover:bg-on-primary/90 transition-all">
              Jelajahi Koleksi
            </Link>
          </div>
        </div>
      </section>

      {/* Category tabs + 2-column products */}
      <section className="max-w-container mx-auto px-margin-mobile md:px-margin-desktop py-12 md:py-20">
        <div className="grid grid-cols-1 lg:grid-cols-4 gap-8">
          {/* Sidebar kategori */}
          <aside className="lg:col-span-1">
            <h3 className="text-title-lg text-on-surface mb-4">Kategori</h3>
            <nav className="space-y-1">
              {["Semua", "Furniture", "Tekstil", "Keramik", "Aksesoris"].map((cat) => (
                <button key={cat} className={`w-full text-left px-4 py-3 rounded-xl text-body-md transition-colors ${cat === "Semua" ? "bg-primary text-on-primary font-semibold" : "text-on-surface-variant hover:bg-surface-container hover:text-primary"}`}>
                  {cat}
                </button>
              ))}
            </nav>
            {/* Promo card */}
            <div className="mt-8 bg-secondary-container/20 rounded-2xl p-5 border border-secondary/20">
              <span className="material-symbols-outlined text-secondary text-[32px]">local_offer</span>
              <h4 className="text-body-lg font-semibold text-on-surface mt-3">Diskon 20%</h4>
              <p className="text-body-md text-on-surface-variant mt-1">Untuk pembelian pertama. Gunakan kode: NUSANTARA20</p>
            </div>
          </aside>

          {/* Products — 2 column, editorial style */}
          <div className="lg:col-span-3">
            <div className="flex items-center justify-between mb-6">
              <p className="text-body-md text-on-surface-variant">{products.length} produk</p>
              <select className="px-4 py-2 rounded-xl border border-outline-variant text-body-md bg-surface-container-lowest">
                <option>Terbaru</option>
                <option>Harga: Rendah ke Tinggi</option>
                <option>Harga: Tinggi ke Rendah</option>
              </select>
            </div>
            {products.length === 0 ? (
              <p className="text-body-lg text-on-surface-variant text-center py-12">Belum ada produk.</p>
            ) : (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-6">
                {products.map((p) => {
                  const price = p.variants[0]?.price_idr ?? 0;
                  return (
                    <Link key={p.id} href={`/p/${p.slug}`} className="group">
                      <div className="aspect-[3/4] rounded-2xl bg-surface-container-high overflow-hidden mb-4 relative">
                        <div className="absolute inset-0 bg-gradient-to-t from-inverse-surface/30 to-transparent opacity-0 group-hover:opacity-100 transition-opacity" />
                        <div className="absolute bottom-4 left-4 right-4 opacity-0 group-hover:opacity-100 transition-all translate-y-2 group-hover:translate-y-0">
                          <span className="bg-surface-container-lowest/90 backdrop-blur text-on-surface text-body-md font-semibold py-2 px-4 rounded-full">
                            Quick View
                          </span>
                        </div>
                      </div>
                      <h3 className="text-body-lg font-semibold text-on-surface group-hover:text-primary transition-colors">{p.title}</h3>
                      <p className="text-body-md text-secondary font-semibold mt-1">{formatRupiah(price)}</p>
                    </Link>
                  );
                })}
              </div>
            )}
          </div>
        </div>
      </section>
    </>
  );
}
