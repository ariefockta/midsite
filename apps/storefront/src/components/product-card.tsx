import Link from "next/link";
import { formatRupiah } from "@/lib/utils";
import { WishlistHeart } from "@/components/wishlist-heart";

const POSTGREST_URL = process.env.POSTGREST_URL ?? "http://localhost:5430";
const ADMIN_PUBLIC_ORIGIN = process.env.ADMIN_PUBLIC_ORIGIN ?? "http://localhost:3001";

interface Props {
  slug: string;
  title: string;
  category?: string;
  imageUrl?: string | null;
  productId?: string;
  priceIdr: number;
  ratingAverage?: number;
  ratingCount?: number;
  soldCount?: number;
  planId?: string;
}

async function getProductImage(productId?: string): Promise<string | null> {
  if (!productId) return null;
  try {
    const res = await fetch(
      `${POSTGREST_URL}/product_image?product_id=eq.${productId}&select=public_url&order=order_index.asc&limit=1`,
      { cache: "no-store" },
    );
    if (!res.ok) return null;
    const rows = await res.json();
    return normalizePublicUrl(rows[0]?.public_url);
  } catch { return null; }
}

function normalizePublicUrl(url: string | null | undefined): string | null {
  if (!url) return null;
  if (url.startsWith("http://") || url.startsWith("https://")) return url;
  if (url.startsWith("/uploads/")) return `${ADMIN_PUBLIC_ORIGIN}${url}`;
  return url;
}

export async function ProductCard({
  slug,
  title,
  category,
  imageUrl,
  productId,
  priceIdr,
  ratingAverage = 0,
  ratingCount = 0,
  soldCount = 0,
  planId,
}: Props) {
  const imgSrc = normalizePublicUrl(imageUrl) ?? await getProductImage(productId);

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
          {/* Quick actions on hover */}
          <div className="absolute inset-x-0 bottom-0 p-4 opacity-0 group-hover:opacity-100 transform translate-y-4 group-hover:translate-y-0 transition-all duration-300 hidden md:flex justify-center gap-2">
            <span className="flex-1 bg-surface-container-lowest/90 backdrop-blur text-on-surface font-label text-label-sm py-2 px-3 rounded-lg shadow-sm text-center">
              View
            </span>
            {planId !== "starter" && (
              <span className="flex-1 bg-secondary-container text-on-secondary-container font-label text-label-sm py-2 px-3 rounded-lg shadow-sm text-center">
                Add
              </span>
            )}
          </div>
        </div>
      </Link>
      <div className="flex flex-col gap-1 px-1">
        {category && (
          <span className="font-label text-label-sm text-on-surface-variant uppercase tracking-wider">
            {category}
          </span>
        )}
        <div className="flex justify-between items-start gap-2">
          <Link href={`/p/${slug}`}>
            <h3 className="text-title-lg text-on-surface leading-tight line-clamp-2 hover:text-primary transition-colors">
              {title}
            </h3>
          </Link>
          <WishlistHeart item={{ slug, title, imageUrl: imgSrc, priceIdr }} />
        </div>
        <span className="text-body-lg text-secondary font-semibold mt-2">
          {formatRupiah(priceIdr)}
        </span>
        <div className="mt-1 flex flex-wrap items-center gap-x-2 gap-y-1 text-label-sm text-on-surface-variant">
          <span className="inline-flex items-center gap-1 text-secondary">
            <span
              className="material-symbols-outlined text-[16px]"
              style={{ fontVariationSettings: ratingAverage > 0 ? "'FILL' 1" : "'FILL' 0" }}
            >
              star
            </span>
            <span>{ratingAverage > 0 ? ratingAverage.toFixed(1) : "0.0"}</span>
          </span>
          <span aria-hidden="true">·</span>
          <span>{ratingCount > 0 ? `${ratingCount} ulasan` : "Belum ada ulasan"}</span>
          <span aria-hidden="true">·</span>
          <span>{soldCount} terjual</span>
        </div>
      </div>
    </div>
  );
}
