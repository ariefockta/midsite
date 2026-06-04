"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { MobileNav } from "./mobile-nav";

export function AdminTopbar() {
  const router = useRouter();
  const [searchQuery, setSearchQuery] = useState("");

  function handleSearch(e: React.FormEvent) {
    e.preventDefault();
    if (searchQuery.trim()) router.push(`/products?q=${encodeURIComponent(searchQuery.trim())}`);
  }

  return (
    <header className="fixed top-0 z-40 bg-surface border-b border-outline-variant shadow-sm shadow-primary/5 flex justify-between items-center h-16 px-4 lg:pl-[304px] lg:pr-10 w-full">
      <div className="flex items-center gap-4">
        <MobileNav />
        <div className="lg:hidden text-title-lg font-bold text-primary">Midsite</div>
        <form onSubmit={handleSearch} className="hidden md:flex relative group w-64 lg:w-96">
          <span className="material-symbols-outlined absolute left-3 top-1/2 -translate-y-1/2 text-on-surface-variant group-focus-within:text-primary transition-colors">search</span>
          <input
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="w-full h-10 pl-10 pr-4 bg-surface-container-low border-none rounded-full text-body-md focus:ring-2 focus:ring-primary focus:bg-surface-container-lowest transition-all placeholder:text-outline"
            placeholder="Search orders, products..."
            type="text"
          />
        </form>
      </div>
      <div className="flex items-center gap-2 lg:gap-3">
        <button onClick={() => router.push("/orders")} className="text-on-surface-variant hover:bg-surface-container rounded-full p-2 transition-all h-10 w-10 flex items-center justify-center" title="Orders">
          <span className="material-symbols-outlined">notifications</span>
        </button>
        <button onClick={() => router.push("/help")} className="text-on-surface-variant hover:bg-surface-container rounded-full p-2 transition-all h-10 w-10 items-center justify-center hidden md:flex" title="Help">
          <span className="material-symbols-outlined">chat_bubble</span>
        </button>
        <div className="relative group">
          <button className="text-on-surface-variant hover:bg-surface-container rounded-full p-2 transition-all h-10 w-10 flex items-center justify-center">
            <span className="material-symbols-outlined fill" style={{ fontVariationSettings: "'FILL' 1" }}>account_circle</span>
          </button>
          <div className="absolute right-0 top-full mt-1 w-48 bg-surface-container-lowest rounded-xl border border-outline-variant/30 shadow-lg opacity-0 invisible group-hover:opacity-100 group-hover:visible transition-all duration-200 z-50">
            <button onClick={() => router.push("/settings")} className="w-full flex items-center gap-3 px-4 py-3 text-body-md text-on-surface hover:bg-surface-container-low rounded-t-xl transition-colors">
              <span className="material-symbols-outlined text-[18px]">settings</span>
              Settings
            </button>
            <button onClick={() => router.push("/logout")} className="w-full flex items-center gap-3 px-4 py-3 text-body-md text-error hover:bg-error-container/20 rounded-b-xl transition-colors">
              <span className="material-symbols-outlined text-[18px]">logout</span>
              Logout
            </button>
          </div>
        </div>
      </div>
    </header>
  );
}
