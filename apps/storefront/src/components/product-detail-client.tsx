"use client";

import { useState } from "react";
import { AddToCartForm } from "@/components/add-to-cart-form";
import { ImageZoom } from "@/components/image-zoom";
import { formatRupiah } from "@/lib/utils";

interface Variant {
  id: string;
  sku: string;
  title: string;
  price_idr: number;
  compare_at_price: number | null;
  image_url: string | null;
}

interface SizeGuideColumn {
  label: string;
  measurements: Array<{ size: string; value: string }>;
}

interface Props {
  tenantId: string;
  productSlug: string;
  productTitle: string;
  productDescription: string;
  variants: Variant[];
  productImages: string[];
  sizeGuideEnabled: boolean;
  sizeGuideJson: SizeGuideColumn[];
  planId: string;
  whatsappNumber: string;
}

export function ProductDetailClient({
  tenantId,
  productSlug,
  productTitle,
  productDescription,
  variants,
  productImages,
  sizeGuideEnabled,
  sizeGuideJson,
  planId,
  whatsappNumber,
}: Props) {
  const galleryImages = Array.from(
    new Set([
      ...productImages,
      ...variants.map((variant) => variant.image_url).filter((url): url is string => Boolean(url)),
    ]),
  );
  const [currentImage, setCurrentImage] = useState<string | null>(
    galleryImages[0] ?? null,
  );

  return (
    <div className="grid grid-cols-1 gap-8 lg:grid-cols-12 lg:gap-12">
      {/* Image Gallery */}
      <div className="order-1 flex flex-col gap-4 lg:col-span-6">
        <div className="relative mx-auto aspect-[4/3] w-full max-w-[620px] overflow-hidden rounded-2xl border border-outline-variant bg-surface-container-lowest shadow-card group">
          <div className="w-full h-full flex items-center justify-center">
            {currentImage ? (
              <ImageZoom src={currentImage} alt={productTitle}>
                <img
                  src={currentImage}
                  alt={productTitle}
                  className="w-full h-full object-contain bg-white cursor-zoom-in"
                />
              </ImageZoom>
            ) : (
              <div className="w-full h-full bg-gradient-to-br from-surface-container-low to-surface-container-high flex items-center justify-center">
                <span className="material-symbols-outlined text-[80px] text-outline-variant/40">
                  image
                </span>
              </div>
            )}
          </div>
          {/* In Stock badge */}
          <div className="absolute top-4 left-4 bg-surface-container-lowest/90 backdrop-blur-sm border border-outline-variant px-3 py-1.5 rounded-full shadow-sm flex items-center gap-1.5">
            <span className="w-2 h-2 rounded-full bg-tertiary" />
            <span className="font-label text-label-sm text-on-surface font-semibold uppercase tracking-wider">
              In Stock
            </span>
          </div>
        </div>
        {/* Thumbnails */}
        {galleryImages.length > 1 && (
          <div className="mx-auto flex w-full max-w-[620px] min-w-0 gap-2 overflow-x-auto overscroll-x-contain pb-1">
            {galleryImages.map((img, idx) => (
              <button
                key={idx}
                onClick={() => setCurrentImage(img)}
                className={`w-16 h-16 rounded-lg overflow-hidden border-2 transition-all shrink-0 ${
                  currentImage === img ? "border-primary" : "border-outline-variant/30 hover:border-primary/50"
                }`}
              >
                <img src={img} alt={`${productTitle} ${idx + 1}`} className="w-full h-full object-contain bg-white" />
              </button>
            ))}
          </div>
        )}
      </div>

      {/* Product Info */}
      <div className="order-2 flex flex-col pt-2 lg:col-span-6 lg:pt-0">
        <h1 className="text-display-lg-mobile lg:text-headline-md text-on-surface mb-3">
          {productTitle}
        </h1>

        {variants.length > 0 && (
          <div className="flex items-baseline gap-4 mb-6">
            <span className="text-headline-md text-secondary font-bold">
              {formatRupiah(Math.min(...variants.map((v) => v.price_idr)))}
            </span>
            {variants.some((v) => v.compare_at_price && v.compare_at_price > v.price_idr) && (
              <span className="text-body-lg text-on-surface-variant line-through">
                {formatRupiah(Math.max(...variants.filter((v) => v.compare_at_price).map((v) => v.compare_at_price!)))}
              </span>
            )}
          </div>
        )}

        {/* Add to Cart */}
        <AddToCartForm
          tenantId={tenantId}
          productSlug={productSlug}
          productTitle={productTitle}
          variants={variants}
          imageUrl={currentImage}
          onVariantImageChange={(url) => { if (url) setCurrentImage(url); }}
          planId={planId}
          whatsappNumber={whatsappNumber}
        />
      </div>

      <div className="order-3 w-full rounded-2xl border border-outline-variant/20 bg-surface-container-lowest p-5 lg:col-span-6 lg:max-w-[620px]">
        <h2 className="mb-2 text-title-sm font-semibold text-on-surface">Deskripsi produk</h2>
        <p className="whitespace-pre-line break-words text-body-md leading-relaxed text-on-surface-variant [overflow-wrap:anywhere]">
          {productDescription || "Deskripsi produk belum tersedia."}
        </p>
      </div>

      {sizeGuideEnabled && sizeGuideJson.length > 0 && (
        <details className="order-4 w-full rounded-2xl border border-outline-variant/30 bg-surface-container-lowest shadow-card lg:col-span-6 lg:max-w-[620px]">
          <summary className="flex cursor-pointer list-none items-center justify-between gap-3 px-5 py-4">
            <span className="flex items-center gap-2 text-body-md font-semibold text-on-surface">
              <span className="material-symbols-outlined text-primary text-[20px]">straighten</span>
              Panduan Ukuran
            </span>
            <span className="material-symbols-outlined text-on-surface-variant">expand_more</span>
          </summary>
          <div className="border-t border-outline-variant/20 p-4">
            <div className="overflow-x-auto rounded-xl border border-outline-variant/30">
              <table className="w-full text-body-sm">
                <thead>
                  <tr className="bg-surface-container-low">
                    <th className="px-3 py-2 text-left text-label-sm text-on-surface-variant font-medium">Ukuran</th>
                    {sizeGuideJson.map((col) => (
                      <th key={col.label} className="px-3 py-2 text-left text-label-sm text-on-surface-variant font-medium capitalize">
                        {col.label} (cm)
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {sizeGuideJson[0]?.measurements.map((_, rowIdx) => (
                    <tr key={rowIdx} className="border-t border-outline-variant/20">
                      <td className="px-3 py-2 font-medium text-on-surface">
                        {sizeGuideJson[0]?.measurements[rowIdx]?.size}
                      </td>
                      {sizeGuideJson.map((col) => (
                        <td key={col.label} className="px-3 py-2 text-on-surface-variant">
                          {col.measurements[rowIdx]?.value}
                        </td>
                      ))}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </details>
      )}
    </div>
  );
}
