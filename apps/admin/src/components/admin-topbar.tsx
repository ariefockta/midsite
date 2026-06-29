"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { MobileNav } from "./mobile-nav";
import { useLocale } from "./locale-provider";
import { useSidebar } from "./sidebar-context";

type TenantRole = "owner" | "admin" | "staff";

export function AdminTopbar({
  hiddenPaths = [],
  profileName = null,
  profileRole = null,
  profileEmail = null,
}: {
  hiddenPaths?: string[];
  profileName?: string | null;
  profileRole?: TenantRole | null;
  profileEmail?: string | null;
}) {
  const router = useRouter();
  const { locale, t } = useLocale();
  const { collapsed } = useSidebar();
  const [searchQuery, setSearchQuery] = useState("");
  const [switching, setSwitching] = useState(false);
  const canOpenSettings = !hiddenPaths.includes("/settings");
  const roleLabel =
    profileRole === "owner" ? "Owner" : profileRole === "admin" ? "Admin" : profileRole === "staff" ? "Staff" : "User";
  const fallbackName = profileEmail ? profileEmail.split("@")[0] : "User";
  const nameLabel = profileName?.trim() ? profileName : fallbackName;

  function handleSearch(e: React.FormEvent) {
    e.preventDefault();
    if (searchQuery.trim()) router.push(`/products?q=${encodeURIComponent(searchQuery.trim())}`);
  }

  async function switchLocale(newLocale: "id" | "en") {
    if (newLocale === locale || switching) return;
    setSwitching(true);
    try {
      await fetch(`/api/locale?lang=${newLocale}`, { method: "POST" });
      router.refresh();
    } finally {
      setSwitching(false);
    }
  }

  return (
    <header className={`fixed top-0 z-40 bg-surface border-b border-outline-variant/50 shadow-sm shadow-primary/5 flex justify-between items-center h-14 px-4 w-full transition-all duration-300 ${collapsed ? "lg:pl-[88px]" : "lg:pl-[256px]"} lg:pr-8`}>
      <div className="flex items-center gap-4">
        <MobileNav hiddenPaths={hiddenPaths} />
        <form onSubmit={handleSearch} className="hidden md:flex relative group w-64 lg:w-96">
          <span className="material-symbols-outlined absolute left-3 top-1/2 -translate-y-1/2 text-on-surface-variant group-focus-within:text-primary transition-colors">search</span>
          <input
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="w-full h-10 pl-10 pr-4 bg-surface-container-low border-none rounded-full text-body-md focus:ring-2 focus:ring-primary focus:bg-surface-container-lowest transition-all placeholder:text-outline"
            placeholder={t("topbar.searchPlaceholder")}
            type="text"
          />
        </form>
      </div>
      <div className="flex items-center gap-2 lg:gap-3">
        <div className="flex items-center bg-surface-container-low rounded-full p-0.5 border border-outline-variant/30">
          <button
            onClick={() => switchLocale("id")}
            disabled={switching}
            className={`px-2.5 py-1 rounded-full text-label-sm font-label transition-all ${
              locale === "id"
                ? "bg-primary text-on-primary shadow-sm"
                : "text-on-surface-variant hover:text-primary"
            }`}
          >
            ID
          </button>
          <button
            onClick={() => switchLocale("en")}
            disabled={switching}
            className={`px-2.5 py-1 rounded-full text-label-sm font-label transition-all ${
              locale === "en"
                ? "bg-primary text-on-primary shadow-sm"
                : "text-on-surface-variant hover:text-primary"
            }`}
          >
            EN
          </button>
        </div>

        <button onClick={() => router.push("/orders")} className="text-on-surface-variant hover:bg-surface-container rounded-full p-2 transition-all h-10 w-10 flex items-center justify-center" title="Orders">
          <span className="material-symbols-outlined">notifications</span>
        </button>
        <button onClick={() => router.push("/help")} className="text-on-surface-variant hover:bg-surface-container rounded-full p-2 transition-all h-10 w-10 flex items-center justify-center" title="Help">
          <span className="material-symbols-outlined">help</span>
        </button>
        <div className="hidden md:flex flex-col items-end leading-tight">
          <span className="text-label-sm font-label text-on-surface font-semibold">{nameLabel}</span>
          <span className="text-[11px] uppercase tracking-wider text-on-surface-variant">{roleLabel}</span>
        </div>
        <div className="relative group hidden md:block">
          <button className="text-on-surface-variant hover:bg-surface-container rounded-full p-2 transition-all h-10 w-10 flex items-center justify-center">
            <span className="material-symbols-outlined fill" style={{ fontVariationSettings: "'FILL' 1" }}>account_circle</span>
          </button>
          <div className="absolute right-0 top-full mt-1 w-48 bg-surface-container-lowest rounded-xl border border-outline-variant/30 shadow-lg opacity-0 invisible group-hover:opacity-100 group-hover:visible transition-all duration-200 z-50">
            {canOpenSettings ? (
              <button onClick={() => router.push("/settings")} className="w-full flex items-center gap-3 px-4 py-3 text-body-md text-on-surface hover:bg-surface-container-low rounded-t-xl transition-colors">
                <span className="material-symbols-outlined text-[18px]">settings</span>
                {t("nav.settings")}
              </button>
            ) : null}
            <button
              onClick={() => router.push("/logout")}
              className={`w-full flex items-center gap-3 px-4 py-3 text-body-md text-error hover:bg-error-container/20 transition-colors ${
                canOpenSettings ? "rounded-b-xl" : "rounded-xl"
              }`}
            >
              <span className="material-symbols-outlined text-[18px]">logout</span>
              {t("nav.logout")}
            </button>
          </div>
        </div>
      </div>
    </header>
  );
}
