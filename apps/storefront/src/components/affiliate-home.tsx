// Home grid untuk toko afiliasi: menampilkan produk terbit tenant sebagai
// kartu link-hub (tanpa harga/cart). Dipakai dari app/page.tsx saat
// tenant.store_type === 'affiliate'.

import type { AffiliateLink, PublicProduct } from "@/lib/insforge";
import { AffiliateProductCard } from "@/components/affiliate-product-card";

interface Props {
  tenantName: string;
  products: PublicProduct[];
  linksByProduct: Map<string, AffiliateLink[]>;
}

export function AffiliateHome({ tenantName, products, linksByProduct }: Props) {
  return (
    <div className="w-full max-w-container mx-auto px-margin-mobile md:px-margin-desktop py-10 md:py-14">
      <header className="mb-8 flex flex-col gap-2">
        <h1 className="text-display-lg-mobile lg:text-headline-md text-on-surface">{tenantName}</h1>
        <p className="text-body-lg text-on-surface-variant">
          Pilih produk untuk melihat pilihan tautan pembelian di berbagai marketplace.
        </p>
      </header>

      {products.length === 0 ? (
        <div className="rounded-2xl border border-outline-variant/20 bg-surface-container-lowest p-12 text-center shadow-card">
          <span className="material-symbols-outlined text-[48px] text-outline-variant/50">inventory_2</span>
          <p className="mt-4 text-body-lg text-on-surface-variant">Belum ada produk.</p>
        </div>
      ) : (
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-4 md:gap-6">
          {products.map((p) => (
            <AffiliateProductCard
              key={p.id}
              slug={p.slug}
              title={p.title}
              category={p.category?.name}
              imageUrl={p.imageUrl}
              linkCount={linksByProduct.get(p.id)?.length ?? 0}
            />
          ))}
        </div>
      )}
    </div>
  );
}
