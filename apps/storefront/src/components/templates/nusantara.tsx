// Template Nusantara: Full-width banner + sidebar kategori + 2-column products
// Style: tradisional kontemporer, warm, editorial

import Link from "next/link";
import { formatRupiah } from "@/lib/utils";
import type { PublicProduct, PublicVoucher } from "@/lib/insforge";
import type { ContentSettings } from "@/lib/theme";

interface Props {
  tenantName: string;
  products: PublicProduct[];
  vouchers?: PublicVoucher[];
  content?: ContentSettings;
}

function formatVoucherTitle(voucher: PublicVoucher): string {
  if (voucher.discount_type === "percent") return `Diskon ${voucher.discount_value}%`;
  return `Diskon ${formatRupiah(voucher.discount_value)}`;
}

export function TemplateNusantara({ tenantName, products, vouchers = [], content }: Props) {
  const headline = content?.hero?.headline || "Keindahan Nusantara dalam Setiap Detail";
  const subtitle = content?.hero?.subtitle || "Produk kerajinan tangan dari pengrajin lokal terbaik Indonesia.";
  const buttonText = content?.hero?.buttonText || "Jelajahi Koleksi";
  const buttonLink = content?.hero?.buttonLink || "/shop";
  const heroImageUrl = content?.hero?.imageUrl || "";
  const featured = content?.featured ?? { enabled: true, title: "", subtitle: "", limit: 6 };
  const featuredProducts = products.slice(0, featured.limit);
  const categories = Array.from(
    new Map(
      products
        .map((product) => product.category)
        .filter((category): category is { name: string; slug: string } => Boolean(category))
        .map((category) => [category.slug, category]),
    ).values(),
  );
  const promoVoucher = vouchers[0] ?? null;

  return (
    <>
      {/* Full-width banner */}
      <section className="relative w-full overflow-hidden bg-primary">
        {heroImageUrl && <img src={heroImageUrl} alt="" className="absolute inset-0 h-full w-full object-cover opacity-35" />}
        <div className="absolute inset-0 bg-primary/75" />
        <div className="relative z-10 max-w-container mx-auto px-margin-mobile md:px-margin-desktop py-16 md:py-24 text-center">
          <p className="text-label-sm font-label text-on-primary/70 uppercase tracking-widest mb-4">Koleksi Terbaru</p>
          <h1 className="text-display-lg-mobile md:text-display-lg text-on-primary max-w-3xl mx-auto">
            {headline}
          </h1>
          <p className="text-body-lg text-on-primary/80 max-w-xl mx-auto mt-4">
            {subtitle}
          </p>
          <div className="flex gap-4 justify-center mt-8">
            <Link href={buttonLink as never} className="bg-on-primary text-primary text-body-md font-semibold px-8 py-3.5 rounded-full hover:bg-on-primary/90 transition-all">
              {buttonText}
            </Link>
          </div>
        </div>
      </section>

      {/* Category tabs + 2-column products */}
      {featured.enabled && (
      <section className="max-w-container mx-auto px-margin-mobile md:px-margin-desktop py-12 md:py-20">
        <div className="grid grid-cols-1 lg:grid-cols-4 gap-8">
          {/* Sidebar kategori */}
          <aside className="lg:col-span-1">
            <h3 className="text-title-lg text-on-surface mb-4">Kategori</h3>
            <nav className="space-y-1">
              <button className="w-full text-left px-4 py-3 rounded-xl text-body-md transition-colors bg-primary text-on-primary font-semibold">
                Semua
              </button>
              {categories.map((cat) => (
                <button key={cat.slug} className="w-full text-left px-4 py-3 rounded-xl text-body-md transition-colors text-on-surface-variant hover:bg-surface-container hover:text-primary">
                  {cat.name}
                </button>
              ))}
            </nav>
            {promoVoucher && (
              <div className="mt-8 bg-secondary-container/20 rounded-2xl p-5 border border-secondary/20">
                <span className="material-symbols-outlined text-secondary text-[32px]">local_offer</span>
                <h4 className="text-body-lg font-semibold text-on-surface mt-3">{formatVoucherTitle(promoVoucher)}</h4>
                <p className="text-body-md text-on-surface-variant mt-1">
                  Gunakan kode: {promoVoucher.code}
                </p>
              </div>
            )}
          </aside>

          {/* Products â€” 2 column, editorial style */}
          <div className="lg:col-span-3">
            <div className="flex items-center justify-between mb-6">
              <div>
                <h2 className="text-headline-sm text-on-surface">{featured.title || "Produk Pilihan"}</h2>
                <p className="text-body-md text-on-surface-variant">{featured.subtitle || `${featuredProducts.length} produk dari katalog Anda`}</p>
              </div>
              <select className="px-4 py-2 rounded-xl border border-outline-variant text-body-md bg-surface-container-lowest">
                <option>Terbaru</option>
                <option>Harga: Rendah ke Tinggi</option>
                <option>Harga: Tinggi ke Rendah</option>
              </select>
            </div>
            {featuredProducts.length === 0 ? (
              <p className="text-body-lg text-on-surface-variant text-center py-12">Belum ada produk.</p>
            ) : (
              <div className="grid grid-cols-2 lg:grid-cols-3 gap-4 md:gap-5">
                {featuredProducts.map((p) => {
                  const price = p.variants[0]?.price_idr ?? 0;
                  return (
                    <Link key={p.id} href={`/p/${p.slug}`} className="group">
                      <div className="aspect-square rounded-xl bg-surface-container-high overflow-hidden mb-3 relative">
                        {p.imageUrl ? (
                          <img src={p.imageUrl} alt={p.title} className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-105" />
                        ) : (
                          <div className="flex h-full w-full items-center justify-center">
                            <span className="material-symbols-outlined text-[40px] text-outline-variant/40">image</span>
                          </div>
                        )}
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
      )}
    </>
  );
}

