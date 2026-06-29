"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";

export function SearchButton() {
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState("");
  const router = useRouter();

  const handleSearch = (e: React.FormEvent) => {
    e.preventDefault();
    if (query.trim()) {
      router.push(`/shop?q=${encodeURIComponent(query.trim())}`);
      setOpen(false);
      setQuery("");
    }
  };

  return (
    <>
      <button
        onClick={() => setOpen(true)}
        className="text-on-surface-variant hover:text-primary hover:bg-surface-container p-2 rounded-full transition-all"
        aria-label="Search"
      >
        <span className="material-symbols-outlined text-[22px]">search</span>
      </button>

      {open && (
        <div className="fixed inset-0 z-[100] bg-black/40 flex items-start justify-center pt-24 px-4" onClick={() => setOpen(false)}>
          <form
            onSubmit={handleSearch}
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-lg bg-surface-container-lowest rounded-2xl shadow-2xl border border-outline-variant/30 p-4 animate-searchIn"
          >
            <div className="flex items-center gap-3">
              <span className="material-symbols-outlined text-on-surface-variant">search</span>
              <input
                autoFocus
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Cari produk..."
                className="flex-1 text-body-lg text-on-surface bg-transparent outline-none placeholder:text-on-surface-variant/50"
              />
              <button type="button" onClick={() => setOpen(false)} className="text-on-surface-variant hover:text-on-surface p-1">
                <span className="material-symbols-outlined text-[20px]">close</span>
              </button>
            </div>
          </form>
          <style>{`
            @keyframes searchIn { from { opacity: 0; transform: translateY(-12px) scale(0.97); } to { opacity: 1; transform: translateY(0) scale(1); } }
            .animate-searchIn { animation: searchIn 0.2s ease-out; }
          `}</style>
        </div>
      )}
    </>
  );
}
