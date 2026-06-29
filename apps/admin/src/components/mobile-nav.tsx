"use client";

import { useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useLocale } from "./locale-provider";
import { ADMIN_NAV_ITEMS } from "./admin-sidebar";
import type { TranslationKey } from "@midsite/shared/i18n";

const MOBILE_UTILITY_ITEMS: Array<{ href: string; icon: string; labelKey: TranslationKey }> = [
  { href: "/settings", icon: "settings", labelKey: "nav.settings" },
  { href: "/help", icon: "help", labelKey: "nav.help" },
];

export function MobileNav({ hiddenPaths = [] }: { hiddenPaths?: string[] }) {
  const [open, setOpen] = useState(false);
  const pathname = usePathname();
  const { t } = useLocale();

  const visibleItems = [...ADMIN_NAV_ITEMS, ...MOBILE_UTILITY_ITEMS].filter(
    (item) => !hiddenPaths.includes(item.href),
  );
  const visibleTabs = [
    { href: "/", icon: "home", labelKey: "nav.home" as TranslationKey },
    { href: "/orders", icon: "receipt_long", labelKey: "nav.orders" as TranslationKey },
    { href: "/products", icon: "inventory_2", labelKey: "nav.products" as TranslationKey },
    { href: "/settings", icon: "person", labelKey: "nav.profile" as TranslationKey },
  ].filter((tab) => !hiddenPaths.includes(tab.href));

  return (
    <>
      <button
        onClick={() => setOpen(true)}
        className="lg:hidden text-on-surface-variant hover:bg-surface-container rounded-full p-2 transition-all"
        aria-label="Open menu"
      >
        <span className="material-symbols-outlined">menu</span>
      </button>

      {open && (
        <div className="fixed inset-0 bg-inverse-surface/50 z-[60] lg:hidden" onClick={() => setOpen(false)} />
      )}

      <div className={`fixed top-0 left-0 h-full w-[280px] bg-surface-container-low z-[70] flex flex-col transform transition-transform duration-300 lg:hidden ${open ? "translate-x-0" : "-translate-x-full"}`}>
        <div className="flex items-center justify-between px-4 py-4 border-b border-outline-variant">
          <img src="/images/logo.png" alt="Midsite" className="h-7 mix-blend-multiply" />
          <button onClick={() => setOpen(false)} className="text-on-surface-variant hover:bg-surface-container rounded-full p-2">
            <span className="material-symbols-outlined">close</span>
          </button>
        </div>

        <nav className="flex-1 flex flex-col gap-1 p-4 overflow-y-auto">
          {visibleItems.map((item) => {
            const isActive = item.href === "/" ? pathname === "/" : pathname.startsWith(item.href);
            return (
              <Link
                key={item.href}
                href={item.href as never}
                onClick={() => setOpen(false)}
                className={`flex items-center gap-3 px-4 py-3 rounded-lg transition-all ${
                  isActive
                    ? "text-primary font-bold bg-primary-container/10"
                    : "text-on-surface-variant hover:text-primary hover:bg-surface-container-highest"
                }`}
              >
                <span className={`material-symbols-outlined ${isActive ? "fill" : ""}`} style={isActive ? { fontVariationSettings: "'FILL' 1" } : undefined}>
                  {item.icon}
                </span>
                <span className="text-body-md">{t(item.labelKey)}</span>
              </Link>
            );
          })}
        </nav>

        <div className="p-4 border-t border-outline-variant">
          <Link
            href="/logout"
            onClick={() => setOpen(false)}
            className="flex items-center gap-3 px-4 py-3 rounded-lg text-on-surface-variant hover:text-primary hover:bg-surface-container-highest transition-colors"
          >
            <span className="material-symbols-outlined">logout</span>
            <span className="text-body-md">{t("nav.logout")}</span>
          </Link>
        </div>
      </div>

      <MobileBottomNav pathname={pathname} tabs={visibleTabs} />
    </>
  );
}

function MobileBottomNav({
  pathname,
  tabs,
}: {
  pathname: string;
  tabs: Array<{ href: string; icon: string; labelKey: TranslationKey }>;
}) {
  const { t } = useLocale();

  return (
    <nav className="lg:hidden fixed bottom-0 left-0 w-full flex justify-around items-center px-4 py-3 pb-[max(0.75rem,env(safe-area-inset-bottom))] bg-surface-container-lowest shadow-[0_-4px_16px_rgba(0,109,119,0.08)] z-50 rounded-t-xl">
      {tabs.map((tab) => {
        const isActive = tab.href === "/" ? pathname === "/" : pathname.startsWith(tab.href);
        return (
          <Link
            key={tab.href}
            href={tab.href as never}
            className={`flex flex-col items-center justify-center py-1 px-4 rounded-xl transition-colors ${
              isActive
                ? "bg-primary-container text-on-primary-container scale-95"
                : "text-on-surface-variant active:bg-surface-container-high"
            }`}
          >
            <span className="material-symbols-outlined mb-1" style={isActive ? { fontVariationSettings: "'FILL' 1" } : undefined}>
              {tab.icon}
            </span>
            <span className="text-label-sm font-label">{t(tab.labelKey)}</span>
          </Link>
        );
      })}
    </nav>
  );
}
