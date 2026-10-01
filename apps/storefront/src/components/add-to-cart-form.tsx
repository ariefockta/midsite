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
  planId?: string;
  whatsappNumber?: string;
}

export function AddToCartForm({ tenantId, productSlug, productTitle, variants, imageUrl, onVariantImageChange, planId = "starter", whatsappNumber = "" }: Props) {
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

      {/* Add to cart button — hidden for Starter plan (WhatsApp only) */}
      {planId !== "starter" && (
        <button
          type="submit"
          className="w-full bg-primary hover:bg-primary-container text-on-primary text-body-lg font-semibold py-4 px-8 rounded-full transition-all duration-300 shadow-btn-primary hover:shadow-btn-primary-hover hover:-translate-y-0.5 active:translate-y-0 flex items-center justify-center gap-3"
        >
          <span className="material-symbols-outlined text-[20px]">shopping_bag</span>
          Tambah ke Keranjang — {formatRupiah(selected.price_idr * qty)}
        </button>
      )}

      {/* Wishlist */}
      <WishlistButton item={{ slug: productSlug, title: productTitle, imageUrl: selected.image_url ?? imageUrl ?? null, priceIdr: selected.price_idr }} />

      {/* WhatsApp CTA — always shown for Starter, or when whatsappNumber is set */}
      {whatsappNumber ? (
        <a
          href={`https://wa.me/${whatsappNumber.replace(/^0/, "62")}?text=${encodeURIComponent(`Halo, saya tertarik dengan produk: ${productTitle} (${selected.title}) - ${formatRupiah(selected.price_idr)} x ${qty}`)}`}
          target="_blank"
          rel="noopener noreferrer"
          className="w-full bg-[#25D366] hover:bg-[#20bd5a] text-white text-body-lg font-semibold py-4 px-8 rounded-full transition-all duration-300 shadow-sm hover:shadow-md hover:-translate-y-0.5 active:translate-y-0 flex items-center justify-center gap-3"
        >
          <svg className="w-5 h-5 fill-current" viewBox="0 0 24 24"><path d="M17.472 14.382c-.297-.149-1.758-.867-2.03-.967-.273-.099-.471-.148-.67.15-.197.297-.767.966-.94 1.164-.173.199-.347.223-.644.075-.297-.15-1.255-.463-2.39-1.475-.883-.788-1.48-1.761-1.653-2.059-.173-.297-.018-.458.13-.606.134-.133.298-.347.446-.52.149-.174.198-.298.298-.497.099-.198.05-.371-.025-.52-.075-.149-.669-1.612-.916-2.207-.242-.579-.487-.5-.669-.51-.173-.008-.371-.01-.57-.01-.198 0-.52.074-.792.372-.272.297-1.04 1.016-1.04 2.479 0 1.462 1.065 2.875 1.213 3.074.149.198 2.096 3.2 5.077 4.487.709.306 1.262.489 1.694.625.712.227 1.36.195 1.871.118.571-.085 1.758-.719 2.006-1.413.248-.694.248-1.289.173-1.413-.074-.124-.272-.198-.57-.347m-5.421 7.403h-.004a9.87 9.87 0 01-5.031-1.378l-.361-.214-3.741.982.998-3.648-.235-.374a9.86 9.86 0 01-1.51-5.26c.001-5.45 4.436-9.884 9.888-9.884 2.64 0 5.122 1.03 6.988 2.898a9.825 9.825 0 012.893 6.994c-.003 5.45-4.437 9.884-9.885 9.884m8.413-18.297A11.815 11.815 0 0012.05 0C5.495 0 .16 5.335.157 11.892c0 2.096.547 4.142 1.588 5.945L.057 24l6.305-1.654a11.882 11.882 0 005.683 1.448h.005c6.554 0 11.89-5.335 11.893-11.893a11.821 11.821 0 00-3.48-8.413z"/></svg>
          Pesan via WhatsApp
        </a>
      ) : planId === "starter" ? (
        <div className="w-full border border-outline-variant/50 text-on-surface-variant text-body-md py-4 px-8 rounded-full text-center">
          <span className="material-symbols-outlined text-[18px] align-middle mr-2">info</span>
          Nomor WhatsApp belum diatur oleh penjual
        </div>
      ) : null}
    </form>
  );
}
