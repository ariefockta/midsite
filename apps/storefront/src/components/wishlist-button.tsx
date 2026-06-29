"use client";

import { useEffect, useState } from "react";

export interface WishlistItem {
  slug: string;
  title: string;
  imageUrl: string | null;
  priceIdr: number;
}

const STORAGE_KEY = "midsite_wishlist";

function readWishlist(): WishlistItem[] {
  try {
    return JSON.parse(localStorage.getItem(STORAGE_KEY) ?? "[]") as WishlistItem[];
  } catch {
    return [];
  }
}

export function WishlistButton({ item }: { item: WishlistItem }) {
  const [saved, setSaved] = useState(false);

  useEffect(() => {
    const localSaved = readWishlist().some((entry) => entry.slug === item.slug);
    setSaved(localSaved);
    fetch("/api/account/wishlist", { cache: "no-store" })
      .then(async (response) => {
        if (!response.ok) return;
        const remote = await response.json() as Array<{ product_slug: string }>;
        setSaved(remote.some((entry) => entry.product_slug === item.slug));
      })
      .catch(() => {});
  }, [item.slug]);

  async function toggle() {
    const current = readWishlist();
    const willRemove = saved;
    const next = willRemove
      ? current.filter((entry) => entry.slug !== item.slug)
      : [...current, item];
    localStorage.setItem(STORAGE_KEY, JSON.stringify(next));
    setSaved(!willRemove);
    window.dispatchEvent(new Event("midsite:wishlist"));
    try {
      await fetch(willRemove ? `/api/account/wishlist?slug=${encodeURIComponent(item.slug)}` : "/api/account/wishlist", {
        method: willRemove ? "DELETE" : "POST",
        headers: { "Content-Type": "application/json" },
        body: willRemove ? undefined : JSON.stringify(item),
      });
    } catch {
      // Guest/local wishlist remains available if sync is unavailable.
    }
  }

  return (
    <button
      type="button"
      onClick={() => void toggle()}
      className="w-full border border-outline-variant text-on-surface text-body-md font-medium py-3.5 px-8 rounded-full hover:bg-surface-container transition-all flex items-center justify-center gap-2"
    >
      <span className={`material-symbols-outlined text-[20px] ${saved ? "fill text-error" : ""}`}>
        {saved ? "favorite" : "favorite_border"}
      </span>
      {saved ? "Tersimpan di Wishlist" : "Simpan ke Wishlist"}
    </button>
  );
}
