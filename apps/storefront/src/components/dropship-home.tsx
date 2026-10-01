// Dropship home: simple grid of product cards, each linking to that product's
// full section-based landing page (/p/[slug]). Gated upstream on
// tenant.store_type === 'dropship'. Kept intentionally simple and consistent
// with existing storefront styling.

import Link from "next/link";
import type { PublicProduct } from "@/lib/insforge";

interface Props {
  tenantName: string;
  products: PublicProduct[];
}

export function DropshipHome({ tenantName, products }: Props) {
  return (
    <div className="w-full max-w-container mx-auto px-margin-mobile md:px-margin-desktop py-10 md:py-14">
      <header className="mb-8 md:mb-10 text-center">
        <h1 className="text-headline-md md:text-display-sm text-on-surface">{tenantName}</h1>
        <p className="mt-2 text-body-lg text-on-surface-variant">
          Pilih produk untuk melihat penawaran lengkapnya.
        </p>
      </header>

      {products.length === 0 ? (
        <div className="rounded-2xl border border-outline-variant/20 bg-surface-container-lowest p-12 text-center">
          <span className="material-symbols-outlined text-[48px] text-outline-variant/50">inventory_2</span>
          <p className="mt-4 text-body-lg text-on-surface-variant">Belum ada produk.</p>
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5 md:gap-6">
          {products.map((product) => (
            <Link
              key={product.id}
              href={`/p/${product.slug}`}
              className="group flex flex-col overflow-hidden rounded-2xl border border-outline-variant/20 bg-surface-container-lowest shadow-card transition-all hover:-translate-y-0.5 hover:shadow-lg"
            >
              <div className="aspect-video w-full overflow-hidden bg-surface-container-high">
                {product.imageUrl ? (
                  <img
                    src={product.imageUrl}
                    alt={product.title}
                    className="h-full w-full object-cover transition-transform group-hover:scale-105"
                  />
                ) : (
                  <div className="flex h-full w-full items-center justify-center">
                    <span className="material-symbols-outlined text-[40px] text-outline-variant/50">image</span>
                  </div>
                )}
              </div>
              <div className="flex flex-1 flex-col p-5">
                <h2 className="text-title-md font-semibold text-on-surface group-hover:text-primary transition-colors">
                  {product.title}
                </h2>
                {product.description && (
                  <p className="mt-2 line-clamp-2 text-body-md text-on-surface-variant">
                    {product.description}
                  </p>
                )}
                <span className="mt-4 inline-flex items-center gap-1 text-body-md font-medium text-primary">
                  Lihat penawaran
                  <span className="material-symbols-outlined text-[18px]">arrow_forward</span>
                </span>
              </div>
            </Link>
          ))}
        </div>
      )}
    </div>
  );
}
