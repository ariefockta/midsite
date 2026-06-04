"use client";

import { useState, useEffect } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";

const NAV_ITEMS = [
  { href: "/", icon: "dashboard", label: "Dashboard" },
  { href: "/merchants", icon: "storefront", label: "Merchant" },
  { href: "/subscriptions", icon: "credit_card", label: "Langganan" },
  { href: "/chats", icon: "chat", label: "Chat" },
];

export function MobileNav() {
  const [isOpen, setIsOpen] = useState(false);
  const pathname = usePathname();

  // Close on route change
  useEffect(() => {
    setIsOpen(false);
  }, [pathname]);

  // Prevent body scroll when open
  useEffect(() => {
    if (isOpen) {
      document.body.style.overflow = "hidden";
    } else {
      document.body.style.overflow = "";
    }
    return () => {
      document.body.style.overflow = "";
    };
  }, [isOpen]);

  return (
    <>
      {/* Top bar for mobile */}
      <header className="lg:hidden fixed top-0 left-0 right-0 z-40 bg-surface-container-low border-b border-outline-variant px-4 py-3 flex items-center justify-between">
        <div className="flex items-center gap-3">
          <div className="w-8 h-8 rounded-lg bg-tertiary text-on-tertiary flex items-center justify-center text-title-sm font-bold shadow-sm">
            M
          </div>
          <div>
            <h1 className="text-title-sm font-bold text-on-surface leading-tight">Midsite</h1>
            <p className="text-label-sm text-on-surface-variant leading-tight">Super Admin</p>
          </div>
        </div>
        <button
          onClick={() => setIsOpen(true)}
          className="w-10 h-10 rounded-lg flex items-center justify-center hover:bg-surface-container-highest transition-all"
          aria-label="Buka menu navigasi"
        >
          <span className="material-symbols-outlined text-on-surface text-[24px]">menu</span>
        </button>
      </header>

      {/* Overlay */}
      {isOpen && (
        <div
          className="lg:hidden fixed inset-0 z-50 bg-scrim/50 transition-opacity"
          onClick={() => setIsOpen(false)}
          aria-hidden="true"
        />
      )}

      {/* Slide-in panel */}
      <nav
        className={`lg:hidden fixed top-0 right-0 z-50 h-full w-[280px] bg-surface-container-low border-l border-outline-variant transform transition-transform duration-300 ease-in-out ${
          isOpen ? "translate-x-0" : "translate-x-full"
        }`}
      >
        {/* Header */}
        <div className="flex items-center justify-between px-4 py-4 border-b border-outline-variant">
          <div className="flex items-center gap-3">
            <div className="w-9 h-9 rounded-xl bg-tertiary text-on-tertiary flex items-center justify-center text-title-md font-bold shadow-md">
              M
            </div>
            <div>
              <h2 className="text-title-sm font-bold text-on-surface">Midsite</h2>
              <p className="text-label-sm text-on-surface-variant">Super Admin</p>
            </div>
          </div>
          <button
            onClick={() => setIsOpen(false)}
            className="w-9 h-9 rounded-lg flex items-center justify-center hover:bg-surface-container-highest transition-all"
            aria-label="Tutup menu"
          >
            <span className="material-symbols-outlined text-on-surface text-[22px]">close</span>
          </button>
        </div>

        {/* Nav items */}
        <div className="flex flex-col gap-1 p-4">
          {NAV_ITEMS.map((item) => {
            const isActive = item.href === "/" ? pathname === "/" : pathname.startsWith(item.href);
            return (
              <Link
                key={item.href}
                href={item.href as never}
                onClick={() => setIsOpen(false)}
                className={`flex items-center gap-3 px-4 py-3 rounded-lg transition-all duration-200 ${
                  isActive
                    ? "bg-tertiary/10 text-tertiary font-semibold"
                    : "text-on-surface-variant hover:text-on-surface hover:bg-surface-container-highest"
                }`}
              >
                <span
                  className="material-symbols-outlined text-[22px]"
                  style={isActive ? { fontVariationSettings: "'FILL' 1" } : undefined}
                >
                  {item.icon}
                </span>
                <span className="text-body-md">{item.label}</span>
              </Link>
            );
          })}
        </div>

        {/* Logout at bottom */}
        <div className="absolute bottom-0 left-0 right-0 border-t border-outline-variant p-4">
          <a
            href="/logout"
            className="flex items-center gap-3 px-4 py-3 text-error hover:bg-error-container/10 rounded-lg transition-all"
          >
            <span className="material-symbols-outlined text-[22px]">logout</span>
            <span className="text-body-md">Logout</span>
          </a>
        </div>
      </nav>
    </>
  );
}
