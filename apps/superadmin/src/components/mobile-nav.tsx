"use client";

import { useState, useEffect } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";

const NAV_ITEMS = [
  { href: "/", icon: "dashboard", label: "Dashboard" },
  { href: "/merchants", icon: "storefront", label: "Merchant" },
  { href: "/customers", icon: "groups", label: "Pelanggan" },
  { href: "/subscriptions", icon: "credit_card", label: "Langganan" },
  { href: "/disbursements", icon: "account_balance_wallet", label: "Disbursement" },
  { href: "/plans", icon: "workspace_premium", label: "Paket" },
  { href: "/demo", icon: "store", label: "Demo Store" },
  { href: "/chats", icon: "chat", label: "Live Support" },
  { href: "/support", icon: "support", label: "Support" },
  { href: "/audit", icon: "history", label: "Audit Log" },
  { href: "/system", icon: "monitor_heart", label: "Status Sistem" },
  { href: "/settings", icon: "settings", label: "Pengaturan" },
];

export function MobileNav() {
  const [isOpen, setIsOpen] = useState(false);
  const pathname = usePathname();

  useEffect(() => {
    setIsOpen(false);
  }, [pathname]);

  useEffect(() => {
    if (isOpen) {
      document.body.style.overflow = "hidden";
    } else {
      document.body.style.overflow = "";
    }
    return () => { document.body.style.overflow = ""; };
  }, [isOpen]);

  return (
    <>
      <button
        type="button"
        onClick={() => setIsOpen(true)}
        className="lg:hidden fixed top-3 right-16 z-50 w-10 h-10 rounded-lg flex items-center justify-center hover:bg-surface-container-highest transition-all"
        aria-label="Buka menu navigasi"
      >
        <span className="material-symbols-outlined text-on-surface text-[24px]">menu</span>
      </button>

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
        <div className="flex items-center justify-between px-4 py-4 border-b border-outline-variant">
          <div className="flex items-center gap-2">
            <img src="/images/logo.png" alt="Midsite" className="h-6 mix-blend-multiply" />
            <span className="text-title-lg text-on-surface font-bold">Super Admin</span>
          </div>
          <button
            onClick={() => setIsOpen(false)}
            className="w-9 h-9 rounded-lg flex items-center justify-center hover:bg-surface-container-highest transition-all"
            aria-label="Tutup menu"
          >
            <span className="material-symbols-outlined text-on-surface text-[22px]">close</span>
          </button>
        </div>

        <div className="flex max-h-[calc(100dvh-88px)] flex-col gap-1 overflow-y-auto p-4 pb-24">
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
