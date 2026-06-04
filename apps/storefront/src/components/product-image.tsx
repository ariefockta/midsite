// Product image component — fetch from Insforge Storage or show placeholder

const POSTGREST_URL = process.env.POSTGREST_URL ?? "http://localhost:5430";

interface Props {
  productId: string;
  alt: string;
  className?: string;
}

export async function ProductImage({ productId, alt, className }: Props) {
  let imageUrl: string | null = null;

  try {
    const res = await fetch(
      `${POSTGREST_URL}/product_image?product_id=eq.${productId}&select=public_url&order=order_index.asc&limit=1`,
      { next: { revalidate: 300 } },
    );
    if (res.ok) {
      const rows = await res.json();
      imageUrl = rows[0]?.public_url ?? null;
    }
  } catch {}

  if (imageUrl) {
    return (
      <img
        src={imageUrl}
        alt={alt}
        className={className ?? "w-full h-full object-cover"}
      />
    );
  }

  return (
    <div className={`w-full h-full bg-gradient-to-br from-surface-container-low to-surface-container-high flex items-center justify-center ${className ?? ""}`}>
      <span className="material-symbols-outlined text-[48px] text-outline-variant/50">image</span>
    </div>
  );
}
