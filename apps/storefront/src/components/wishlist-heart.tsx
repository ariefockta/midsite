"use client";

import { useEffect, useState } from "react";

const STORAGE_KEY = "midsite_wishlist";

interface Item {
  slug: string;
  title: string;
  imageUrl: string | null;
  priceIdr: number;
}

function readWishlist(): Item[] {
  try {
    return JSON.parse(localStorage.getItem(STORAGE_KEY) ?? "[]");
  } catch { return []; }
}

export function WishlistHeart({ item }: { item: Item }) {
  const [saved, setSaved] = useState(false);

  useEffect(() => {
    setSaved(readWishlist().some((e) => e.slug === item.slug));
    const handler = () => setSaved(readWishlist().some((e) => e.slug === item.slug));
    window.addEventListener("midsite:wishlist", handler);
    return () => window.removeEventListener("midsite:wishlist", handler);
  }, [item.slug]);

  function toggle(e: React.MouseEvent) {
    e.preventDefault();
    e.stopPropagation();
    const current = readWishlist();
    const next = saved
      ? current.filter((entry) => entry.slug !== item.slug)
      : [...current, item];
    localStorage.setItem(STORAGE_KEY, JSON.stringify(next));
    setSaved(!saved);
    window.dispatchEvent(new Event("midsite:wishlist"));
    // Sync to server if logged in (fire-and-forget)
    fetch(saved ? `/api/account/wishlist?slug=${encodeURIComponent(item.slug)}` : "/api/account/wishlist", {
      method: saved ? "DELETE" : "POST",
      headers: { "Content-Type": "application/json" },
      body: saved ? undefined : JSON.stringify(item),
    }).catch(() => {});
  }

  return (
    <button
      onClick={toggle}
      className="text-on-surface-variant hover:text-error transition-colors mt-1 shrink-0"
      aria-label={saved ? "Hapus dari wishlist" : "Simpan ke wishlist"}
    >
      <span
        className={`material-symbols-outlined text-[20px] ${saved ? "text-error" : ""}`}
        style={saved ? { fontVariationSettings: "'FILL' 1" } : undefined}
      >
        {saved ? "favorite" : "favorite_border"}
      </span>
    </button>
  );
}
