// Kartu produk untuk toko afiliasi. Meniru gaya ProductCard tapi TANPA harga,
// rating, dan tombol add-to-cart -- produk afiliasi adalah "link hub".
// Bisa menampilkan jumlah tautan pembelian yang tersedia (opsional).

import Link from "next/link";

const ADMIN_PUBLIC_ORIGIN = process.env.ADMIN_PUBLIC_ORIGIN ?? "http://localhost:3001";

interface Props {
  slug: string;
  title: string;
  category?: string;
  imageUrl?: string | null;
  linkCount?: number;
}

function normalizePublicUrl(url: string | null | undefined): string | null {
  if (!url) return null;
  if (url.startsWith("http://") || url.startsWith("https://")) return url;
  if (url.startsWith("/uploads/")) return `${ADMIN_PUBLIC_ORIGIN}${url}`;
  return url;
}

export function AffiliateProductCard({ slug, title, category, imageUrl, linkCount = 0 }: Props) {
  const imgSrc = normalizePublicUrl(imageUrl);

  return (
    <div className="group flex flex-col gap-3 bg-surface-container-lowest p-3 rounded-2xl shadow-card hover:shadow-card-hover transition-all duration-300 border border-outline-variant/20">
      <Link href={`/p/${slug}`} className="block">
        <div className="relative w-full aspect-[4/3] rounded-xl overflow-hidden bg-surface-container">
          {imgSrc ? (
            <img
              src={imgSrc}
              alt={title}
              className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
            />
          ) : (
            <div className="w-full h-full bg-gradient-to-br from-surface-container-low to-surface-container-high flex items-center justify-center">
              <span className="material-symbols-outlined text-[48px] text-outline-variant/50">
                image
              </span>
            </div>
          )}
        </div>
      </Link>
      <div className="flex flex-col gap-1 px-1">
        {category && (
          <span className="font-label text-label-sm text-on-surface-variant uppercase tracking-wider">
            {category}
          </span>
        )}
        <Link href={`/p/${slug}`}>
          <h3 className="text-title-lg text-on-surface leading-tight line-clamp-2 hover:text-primary transition-colors">
            {title}
          </h3>
        </Link>
        <span className="mt-2 inline-flex w-fit items-center gap-1.5 rounded-full bg-primary/10 px-3 py-1 text-label-sm font-medium text-primary">
          <span className="material-symbols-outlined text-[16px]">shopping_cart_checkout</span>
          {linkCount > 0 ? `${linkCount} marketplace` : "Lihat pilihan"}
        </span>
      </div>
    </div>
  );
}
