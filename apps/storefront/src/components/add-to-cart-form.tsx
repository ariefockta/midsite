"use client";

import { useState } from "react";
import { addToCartAction } from "@/app/actions/cart";
import { formatRupiah } from "@/lib/utils";
import { WishlistButton } from "@/components/wishlist-button";

interface Variant {
  id: string;
  sku: string;
  title: string;
  price_idr: number;
  compare_at_price: number | null;
  image_url: string | null;
}

interface Props {
  tenantId: string;
  productSlug: string;
  productTitle: string;
  variants: Variant[];
  imageUrl?: string | null;
  onVariantImageChange?: (imageUrl: string | null) => void;
}

export function AddToCartForm({ tenantId, productSlug, productTitle, variants, imageUrl, onVariantImageChange }: Props) {
  const [variantId, setVariantId] = useState(variants[0]?.id ?? "");
  const [qty, setQty] = useState(1);
  const selected = variants.find((v) => v.id === variantId) ?? variants[0];

  const handleVariantSelect = (id: string) => {
    setVariantId(id);
    const v = variants.find((vr) => vr.id === id);
    if (onVariantImageChange) {
      onVariantImageChange(v?.image_url ?? null);
    }
  };

  if (!selected) {
    return <p className="text-body-md text-on-surface-variant">Tidak ada varian tersedia.</p>;
  }

  return (
    <form action={addToCartAction} className="flex flex-col gap-6">
      <input type="hidden" name="tenant_id" value={tenantId} />
      <input type="hidden" name="product_slug" value={productSlug} />
      <input type="hidden" name="product_title" value={productTitle} />
      <input type="hidden" name="variant_id" value={selected.id} />
      <input type="hidden" name="variant_title" value={selected.title} />
      <input type="hidden" name="sku" value={selected.sku} />
      <input type="hidden" name="unit_price_idr" value={selected.price_idr} />
      <input type="hidden" name="quantity" value={qty} />

      {/* Variant selector */}
      {(variants.length > 1 || selected.title.toLowerCase() !== "default") && (
        <div>
          <label className="text-body-md font-semibold text-on-surface mb-3 block">
            Pilih Varian
          </label>
          <div className="flex flex-wrap gap-2">
            {variants.map((v) => (
              <button
                key={v.id}
                type="button"
                onClick={() => handleVariantSelect(v.id)}
                className={`px-4 py-2.5 rounded-xl border text-body-md transition-all ${
                  variantId === v.id
                    ? "border-primary bg-primary/5 text-primary font-semibold shadow-sm"
                    : "border-outline-variant text-on-surface-variant hover:border-primary/50 hover:text-primary"
                }`}
              >
                {v.title || v.sku}
                <span className="ml-2 text-label-sm font-label">
                  {formatRupiah(v.price_idr)}
                </span>
                {v.compare_at_price && v.compare_at_price > v.price_idr && (
                  <span className="ml-1 text-label-sm font-label text-on-surface-variant/60 line-through">
                    {formatRupiah(v.compare_at_price)}
                  </span>
                )}
              </button>
            ))}
          </div>
        </div>
      )}

      {/* Quantity */}
      <div>
        <label className="text-body-md font-semibold text-on-surface mb-3 block">
          Jumlah
        </label>
        <div className="flex items-center gap-0 border border-outline-variant rounded-xl overflow-hidden w-fit">
          <button
            type="button"
            onClick={() => setQty((q) => Math.max(1, q - 1))}
            className="px-4 py-3 text-on-surface-variant hover:bg-surface-container transition-colors"
          >
            <span className="material-symbols-outlined text-[20px]">remove</span>
          </button>
          <span className="px-6 py-3 text-body-lg font-semibold text-on-surface min-w-[3rem] text-center border-x border-outline-variant">
            {qty}
          </span>
          <button
            type="button"
            onClick={() => setQty((q) => Math.min(99, q + 1))}
            className="px-4 py-3 text-on-surface-variant hover:bg-surface-container transition-colors"
          >
            <span className="material-symbols-outlined text-[20px]">add</span>
          </button>
        </div>
      </div>

      {/* Add to cart button */}
      <button
        type="submit"
        className="w-full bg-primary hover:bg-primary-container text-on-primary text-body-lg font-semibold py-4 px-8 rounded-full transition-all duration-300 shadow-btn-primary hover:shadow-btn-primary-hover hover:-translate-y-0.5 active:translate-y-0 flex items-center justify-center gap-3"
      >
        <span className="material-symbols-outlined text-[20px]">shopping_bag</span>
        Tambah ke Keranjang — {formatRupiah(selected.price_idr * qty)}
      </button>

      {/* Wishlist */}
      <WishlistButton item={{ slug: productSlug, title: productTitle, imageUrl: selected.image_url ?? imageUrl ?? null, priceIdr: selected.price_idr }} />
    </form>
  );
}
