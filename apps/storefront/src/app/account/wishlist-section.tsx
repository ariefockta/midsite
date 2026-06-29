"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import type { WishlistItem } from "@/components/wishlist-button";
import { formatRupiah } from "@/lib/utils";

const STORAGE_KEY = "midsite_wishlist";

export function WishlistSection() {
  const [items, setItems] = useState<WishlistItem[]>([]);

  useEffect(() => {
    const load = () => {
      try {
        setItems(JSON.parse(localStorage.getItem(STORAGE_KEY) ?? "[]"));
      } catch {
        setItems([]);
      }
    };
    load();
    fetch("/api/account/wishlist", { cache: "no-store" })
      .then(async (response) => {
        if (!response.ok) return;
        const remote = await response.json() as Array<{ product_slug: string; product_title: string; image_url: string | null; price_idr: number }>;
        const local = JSON.parse(localStorage.getItem(STORAGE_KEY) ?? "[]") as WishlistItem[];
        if (local.length) {
          await fetch("/api/account/wishlist", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ items: local }),
          });
        }
        const merged = new Map<string, WishlistItem>();
        for (const item of remote) merged.set(item.product_slug, { slug: item.product_slug, title: item.product_title, imageUrl: item.image_url, priceIdr: item.price_idr });
        for (const item of local) merged.set(item.slug, item);
        const items = [...merged.values()];
        localStorage.setItem(STORAGE_KEY, JSON.stringify(items));
        setItems(items);
      })
      .catch(() => {});
    window.addEventListener("midsite:wishlist", load);
    return () => window.removeEventListener("midsite:wishlist", load);
  }, []);

  async function remove(slug: string) {
    const next = items.filter((item) => item.slug !== slug);
    localStorage.setItem(STORAGE_KEY, JSON.stringify(next));
    setItems(next);
    window.dispatchEvent(new Event("midsite:wishlist"));
    await fetch(`/api/account/wishlist?slug=${encodeURIComponent(slug)}`, { method: "DELETE" }).catch(() => {});
  }

  return (
    <section id="wishlist" className="mb-6 rounded-2xl border border-outline-variant/20 bg-surface-container-lowest p-4 md:p-6 shadow-card">
      <h2 className="text-title-lg text-on-surface">Wishlist</h2>
      <p className="mt-1 text-body-md text-on-surface-variant">Produk yang ingin Anda lihat atau beli nanti.</p>
      {items.length === 0 ? (
        <div className="mt-4 rounded-xl bg-surface-container-low p-5 text-center">
          <span className="material-symbols-outlined text-[32px] text-outline">favorite_border</span>
          <p className="mt-2 text-body-md text-on-surface-variant">Wishlist masih kosong.</p>
          <Link href="/shop" className="mt-2 inline-block text-body-md font-semibold text-primary">Lihat produk</Link>
        </div>
      ) : (
        <div className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-2">
          {items.map((item) => (
            <div key={item.slug} className="flex items-center gap-3 rounded-xl border border-outline-variant/30 p-3 hover:border-primary/40">
              <div className="h-16 w-16 shrink-0 overflow-hidden rounded-lg bg-surface-container-low">
                {item.imageUrl ? <img src={item.imageUrl} alt="" className="h-full w-full object-contain bg-white" /> : null}
              </div>
              <div className="min-w-0 flex-1">
                <Link href={`/p/${item.slug}` as never} className="truncate text-body-md font-semibold text-on-surface hover:text-primary">{item.title}</Link>
                <p className="mt-1 text-body-md font-bold text-secondary">{formatRupiah(item.priceIdr)}</p>
              </div>
              <button type="button" onClick={() => void remove(item.slug)} aria-label={`Hapus ${item.title} dari wishlist`} className="flex h-9 w-9 items-center justify-center rounded-full text-error hover:bg-error/10"><span className="material-symbols-outlined text-[20px]">delete</span></button>
            </div>
          ))}
        </div>
      )}
    </section>
  );
}
