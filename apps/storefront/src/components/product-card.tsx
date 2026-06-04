import Link from "next/link";
import { formatRupiah } from "@/lib/utils";

const POSTGREST_URL = process.env.POSTGREST_URL ?? "http://localhost:5430";

interface Props {
  slug: string;
  title: string;
  category?: string;
  imageUrl?: string | null;
  productId?: string;
  priceIdr: number;
}

async function getProductImage(productId?: string): Promise<string | null> {
  if (!productId) return null;
  try {
    const res = await fetch(
      `${POSTGREST_URL}/product_image?product_id=eq.${productId}&select=public_url&order=order_index.asc&limit=1`,
      { next: { revalidate: 300 } },
    );
    if (!res.ok) return null;
    const rows = await res.json();
    return rows[0]?.public_url ?? null;
  } catch { return null; }
}

export async function ProductCard({ slug, title, category, imageUrl, productId, priceIdr }: Props) {
  const imgSrc = imageUrl ?? await getProductImage(productId);

  return (
    <div className="group flex flex-col gap-4 bg-surface-container-lowest p-4 rounded-2xl shadow-card hover:shadow-card-hover transition-all duration-300 border border-outline-variant/20">
      <Link href={`/p/${slug}`} className="block">
        <div className="relative w-full aspect-square rounded-xl overflow-hidden bg-surface-container">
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
            <span className="flex-1 bg-secondary-container text-on-secondary-container font-label text-label-sm py-2 px-3 rounded-lg shadow-sm text-center">
              Add
            </span>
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
          <button className="text-on-surface-variant hover:text-error transition-colors mt-1 shrink-0">
            <span className="material-symbols-outlined text-[20px]">favorite_border</span>
          </button>
        </div>
        <span className="text-body-lg text-secondary font-semibold mt-2">
          {formatRupiah(priceIdr)}
        </span>
      </div>
    </div>
  );
}
