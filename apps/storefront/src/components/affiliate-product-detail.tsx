// Detail produk untuk toko afiliasi: judul, deskripsi, galeri gambar, dan
// tumpukan tombol afiliasi (satu per marketplace). TANPA cart/checkout.

import type { AffiliateLink } from "@/lib/insforge";
import { AffiliateButtons } from "@/components/affiliate-buttons";

interface Props {
  title: string;
  description: string;
  images: string[];
  links: AffiliateLink[];
}

export function AffiliateProductDetail({ title, description, images, links }: Props) {
  const mainImage = images[0] ?? null;
  const rest = images.slice(1);

  return (
    <div className="grid grid-cols-1 gap-8 lg:grid-cols-12 lg:gap-12">
      {/* Galeri gambar */}
      <div className="order-1 flex flex-col gap-4 lg:col-span-6">
        <div className="relative mx-auto aspect-[4/3] w-full max-w-[620px] overflow-hidden rounded-2xl border border-outline-variant bg-surface-container-lowest shadow-card">
          {mainImage ? (
            <img src={mainImage} alt={title} className="h-full w-full bg-white object-contain" />
          ) : (
            <div className="flex h-full w-full items-center justify-center bg-gradient-to-br from-surface-container-low to-surface-container-high">
              <span className="material-symbols-outlined text-[80px] text-outline-variant/40">image</span>
            </div>
          )}
        </div>
        {rest.length > 0 && (
          <div className="mx-auto grid w-full max-w-[620px] grid-cols-4 gap-2">
            {rest.map((img, idx) => (
              <div
                key={idx}
                className="aspect-square overflow-hidden rounded-lg border border-outline-variant/30"
              >
                <img src={img} alt={`${title} ${idx + 2}`} className="h-full w-full bg-white object-contain" />
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Info + tombol afiliasi */}
      <div className="order-2 flex flex-col pt-2 lg:col-span-6 lg:pt-0">
        <h1 className="text-display-lg-mobile lg:text-headline-md text-on-surface mb-4">{title}</h1>
        <div className="mb-6">
          <h2 className="mb-3 text-title-sm font-semibold text-on-surface">Beli di marketplace</h2>
          <AffiliateButtons links={links} />
        </div>
      </div>

      {/* Deskripsi */}
      <div className="order-3 w-full rounded-2xl border border-outline-variant/20 bg-surface-container-lowest p-5 lg:col-span-6 lg:max-w-[620px]">
        <h2 className="mb-2 text-title-sm font-semibold text-on-surface">Deskripsi produk</h2>
        <p className="whitespace-pre-line break-words text-body-md leading-relaxed text-on-surface-variant [overflow-wrap:anywhere]">
          {description || "Deskripsi produk belum tersedia."}
        </p>
      </div>
    </div>
  );
}
