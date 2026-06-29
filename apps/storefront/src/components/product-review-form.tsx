"use client";

import { useState } from "react";
import { submitProductReviewAction } from "@/app/p/[slug]/review-actions";

export function ProductReviewForm({
  productId,
  productSlug,
  existingRating = 0,
}: {
  productId: string;
  productSlug: string;
  existingRating?: number;
}) {
  const [rating, setRating] = useState(existingRating);

  return (
    <form action={submitProductReviewAction} className="space-y-4 rounded-2xl border border-outline-variant/30 bg-surface-container-lowest p-5">
      <input type="hidden" name="product_id" value={productId} />
      <input type="hidden" name="product_slug" value={productSlug} />
      <input type="hidden" name="rating" value={rating} />
      <div>
        <p className="text-body-md font-semibold text-on-surface">Rating Anda</p>
        <div className="mt-2 flex gap-1">
          {[1, 2, 3, 4, 5].map((value) => (
            <button
              key={value}
              type="button"
              onClick={() => setRating(value)}
              aria-label={`${value} bintang`}
              className="text-secondary"
            >
              <span
                className="material-symbols-outlined text-[30px]"
                style={{ fontVariationSettings: value <= rating ? "'FILL' 1" : "'FILL' 0" }}
              >
                star
              </span>
            </button>
          ))}
        </div>
      </div>
      <input
        name="title"
        maxLength={120}
        placeholder="Judul review (opsional)"
        className="w-full rounded-xl border border-outline-variant bg-surface-container-lowest px-4 py-3 text-body-md"
      />
      <textarea
        name="comment"
        required
        maxLength={2000}
        rows={4}
        placeholder="Ceritakan pengalaman Anda menggunakan produk ini"
        className="w-full rounded-xl border border-outline-variant bg-surface-container-lowest px-4 py-3 text-body-md"
      />
      <button
        disabled={rating === 0}
        className="rounded-full bg-primary px-6 py-3 text-body-md font-semibold text-on-primary disabled:opacity-50"
      >
        Kirim Review
      </button>
    </form>
  );
}
