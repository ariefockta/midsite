"use client";

import { useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";

const NAV_ITEMS = [
  { href: "/", icon: "dashboard", label: "Dashboard" },
  { href: "/products", icon: "inventory_2", label: "Products" },
  { href: "/orders", icon: "shopping_cart", label: "Orders" },
  { href: "/editor", icon: "palette", label: "Storefront" },
  { href: "/analytics", icon: "analytics", label: "Analytics" },
  { href: "/billing", icon: "credit_card", label: "Billing" },
  { href: "/settings", icon: "settings", label: "Settings" },
  { href: "/help", icon: "help", label: "Help" },
];

export function MobileNav() {
  const [open, setOpen] = useState(false);
  const pathname = usePathname();

  return (
    <>
      {/* Hamburger */}
      <button
        onClick={() => setOpen(true)}
        className="lg:hidden text-on-surface-variant hover:bg-surface-container rounded-full p-2 transition-all"
        aria-label="Open menu"
      >
        <span className="material-symbols-outlined">menu</span>
      </button>

      {/* Overlay */}
      {open && (
        <div className="fixed inset-0 bg-inverse-surface/50 z-[60] lg:hidden" onClick={() => setOpen(false)} />
      )}

      {/* Drawer */}
      <div className={`fixed top-0 left-0 h-full w-[280px] bg-surface-container-low z-[70] flex flex-col transform transition-transform duration-300 lg:hidden ${open ? "translate-x-0" : "-translate-x-full"}`}>
        {/* Header */}
        <div className="flex items-center justify-between px-4 py-5 border-b border-outline-variant">
          <div className="flex items-center gap-3">
            <div className="w-9 h-9 rounded-lg bg-primary text-on-primary flex items-center justify-center font-bold shadow-md">M</div>
            <span className="text-title-lg font-bold text-primary">Midsite</span>
          </div>
          <button onClick={() => setOpen(false)} className="text-on-surface-variant hover:bg-surface-container rounded-full p-2">
            <span className="material-symbols-outlined">close</span>
          </button>
        </div>

        {/* CTA */}
        <Link
          href="/products/new"
          onClick={() => setOpen(false)}
          className="mx-4 mt-4 mb-2 bg-primary text-on-primary h-12 rounded-xl text-body-md font-semibold hover:bg-tertiary transition-colors flex items-center justify-center gap-2 shadow-md"
        >
          <span className="material-symbols-outlined text-[20px]">add</span>
          Add New Product
        </Link>

        {/* Nav items */}
        <nav className="flex-1 flex flex-col gap-1 p-4">
          {NAV_ITEMS.map((item) => {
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
                <span className="text-body-md">{item.label}</span>
              </Link>
            );
          })}
        </nav>

        {/* Bottom */}
        <div className="p-4 border-t border-outline-variant">
          <Link
            href="/logout"
            onClick={() => setOpen(false)}
            className="flex items-center gap-3 px-4 py-3 rounded-lg text-on-surface-variant hover:text-primary hover:bg-surface-container-highest transition-colors"
          >
            <span className="material-symbols-outlined">logout</span>
            <span className="text-body-md">Logout</span>
          </Link>
        </div>
      </div>

      {/* Mobile Bottom Nav Bar */}
      <MobileBottomNav pathname={pathname} />
    </>
  );
}

function MobileBottomNav({ pathname }: { pathname: string }) {
  const tabs = [
    { href: "/", icon: "home", label: "Home" },
    { href: "/orders", icon: "receipt_long", label: "Orders" },
    { href: "/products", icon: "inventory_2", label: "Products" },
    { href: "/settings", icon: "person", label: "Profile" },
  ];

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
            <span className="text-label-sm font-label">{tab.label}</span>
          </Link>
        );
      })}
    </nav>
  );
}
