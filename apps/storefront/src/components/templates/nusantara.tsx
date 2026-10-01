import Link from "next/link";
import { formatRupiah } from "@/lib/utils";
import type { PublicProduct, PublicVoucher } from "@/lib/insforge";
import type { ContentSettings } from "@/lib/theme";

interface Props {
  tenantName: string;
  products: PublicProduct[];
  vouchers?: PublicVoucher[];
  content?: ContentSettings;
  planId?: string;
}

function formatVoucherTitle(voucher: PublicVoucher): string {
  if (voucher.discount_type === "percent") return `Diskon ${voucher.discount_value}%`;
  return `Diskon ${formatRupiah(voucher.discount_value)}`;
}

export function TemplateNusantara({ tenantName, products, vouchers = [], content }: Props) {
  const headline = content?.hero?.headline || "Katalog pilihan dari toko lokal";
  const subtitle = content?.hero?.subtitle || "Tampilan katalog yang padat, hangat, dan mudah dijelajahi untuk banyak produk.";
  const buttonText = content?.hero?.buttonText || "Jelajahi Koleksi";
  const buttonLink = content?.hero?.buttonLink || "/shop";
  const heroImageUrl = content?.hero?.imageUrl || "";
  const featured = content?.featured ?? { enabled: true, title: "", subtitle: "", limit: 8 };
  const featuredProducts = products.slice(0, featured.limit || 8);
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
    <div className="bg-[#fff8ed]">
      <section className="relative overflow-hidden border-y border-[#8e4e14]/10 bg-[#8e4e14]">
        {heroImageUrl ? <img src={heroImageUrl} alt="" className="absolute inset-0 h-full w-full object-cover opacity-35" /> : <Pattern />}
        <div className="absolute inset-0 bg-gradient-to-br from-[#5f2f09]/90 via-[#8e4e14]/80 to-[#c47a2c]/75" />
        <div className="relative mx-auto grid max-w-container gap-8 px-margin-mobile py-14 text-white md:px-margin-desktop md:py-20 lg:grid-cols-[1fr_360px] lg:items-end">
          <div>
            <p className="text-label-sm font-semibold uppercase tracking-[0.28em] text-white/70">{tenantName}</p>
            <h1 className="mt-4 max-w-3xl text-display-lg-mobile md:text-display-lg">{headline}</h1>
            <p className="mt-4 max-w-2xl text-body-lg leading-relaxed text-white/80">{subtitle}</p>
            <Link href={buttonLink as never} className="mt-8 inline-flex items-center gap-2 rounded-full bg-white px-7 py-3.5 text-body-md font-bold text-[#6f370d] transition-all hover:bg-white/90">
              {buttonText}
              <span className="material-symbols-outlined text-[19px]">arrow_forward</span>
            </Link>
          </div>
        </div>
      </section>

      {featured.enabled && (
        <section className="mx-auto grid max-w-container gap-7 px-margin-mobile py-12 md:px-margin-desktop md:py-16 lg:grid-cols-[260px_1fr]">
          <aside className="space-y-5 lg:sticky lg:top-24 lg:self-start">
            <div className="rounded-3xl border border-[#8e4e14]/15 bg-white p-5 shadow-sm">
              <h3 className="text-title-md font-bold text-[#4d2509]">Kategori</h3>
              <div className="mt-4 flex gap-2 overflow-x-auto pb-1 lg:block lg:space-y-2 lg:overflow-visible lg:pb-0">
                <Link href="/shop" className="block shrink-0 rounded-full bg-[#8e4e14] px-4 py-2 text-body-sm font-semibold text-white lg:rounded-xl">
                  Semua
                </Link>
                {categories.map((category) => (
                  <Link key={category.slug} href={`/shop?category=${category.slug}`} className="block shrink-0 rounded-full border border-[#8e4e14]/15 bg-[#fff8ed] px-4 py-2 text-body-sm font-semibold text-[#6f370d] transition-colors hover:bg-[#f4e4cc] lg:rounded-xl">
                    {category.name}
                  </Link>
                ))}
              </div>
            </div>
            {promoVoucher && (
              <div className="rounded-3xl bg-[#4d2509] p-5 text-white shadow-card">
                <span className="material-symbols-outlined text-[32px] text-[#f7c889]">local_offer</span>
                <h4 className="mt-3 text-title-md font-bold">{formatVoucherTitle(promoVoucher)}</h4>
                <p className="mt-1 text-body-sm text-white/70">Kode: <span className="font-bold text-white">{promoVoucher.code}</span></p>
              </div>
            )}
          </aside>

          <div>
            <div className="mb-6 flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
              <div>
                <h2 className="text-headline-sm text-[#241105] md:text-headline-md">{featured.title || "Etalase Produk"}</h2>
                <p className="mt-1 text-body-md text-[#6f370d]/75">{featured.subtitle || `${featuredProducts.length} produk ditampilkan dari katalog.`}</p>
              </div>
              <Link href="/shop" className="text-body-md font-bold text-[#8e4e14]">Buka katalog penuh</Link>
            </div>
            {featuredProducts.length === 0 ? (
              <EmptyState />
            ) : (
              <div className="grid grid-cols-2 gap-4 md:grid-cols-3 xl:grid-cols-4">
                {featuredProducts.map((product) => (
                  <WarmProduct key={product.id} product={product} />
                ))}
              </div>
            )}
          </div>
        </section>
      )}
    </div>
  );
}

function WarmProduct({ product }: { product: PublicProduct }) {
  const price = product.variants[0]?.price_idr ?? 0;
  return (
    <Link href={`/p/${product.slug}`} className="group rounded-3xl border border-[#8e4e14]/10 bg-white p-3 shadow-sm transition-all hover:-translate-y-1 hover:shadow-card">
      <div className="aspect-square overflow-hidden rounded-2xl bg-[#f4e4cc]">
        {product.imageUrl ? <img src={product.imageUrl} alt={product.title} className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-105" /> : <Placeholder icon="inventory_2" />}
      </div>
      <p className="mt-3 line-clamp-2 text-body-md font-bold text-[#241105]">{product.title}</p>
      <p className="mt-1 text-body-sm font-semibold text-[#8e4e14]">{formatRupiah(price)}</p>
    </Link>
  );
}

function Placeholder({ icon }: { icon: string }) {
  return <div className="flex h-full w-full items-center justify-center"><span className="material-symbols-outlined text-[40px] text-[#8e4e14]/35">{icon}</span></div>;
}

function EmptyState() {
  return <div className="rounded-3xl border border-dashed border-[#8e4e14]/20 bg-white p-10 text-center text-[#6f370d]/75">Belum ada produk yang diterbitkan.</div>;
}

function Pattern() {
  return (
    <div className="absolute inset-0 opacity-25">
      <div className="absolute -left-16 top-10 h-56 w-56 rounded-full border border-white/40" />
      <div className="absolute bottom-0 right-10 h-72 w-72 rounded-full border border-white/30" />
      <div className="absolute left-1/2 top-0 h-full w-px bg-white/30" />
    </div>
  );
}
