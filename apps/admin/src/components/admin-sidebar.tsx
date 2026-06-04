"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

const NAV_ITEMS = [
  { href: "/", icon: "dashboard", label: "Dashboard" },
  { href: "/products", icon: "inventory_2", label: "Products" },
  { href: "/orders", icon: "shopping_cart", label: "Orders" },
  { href: "/staff", icon: "group", label: "Staff" },
  { href: "/vouchers", icon: "sell", label: "Voucher" },
  { href: "/editor", icon: "palette", label: "Storefront" },
  { href: "/analytics", icon: "analytics", label: "Analytics" },
  { href: "/billing", icon: "credit_card", label: "Billing" },
];

export function AdminSidebar() {
  const pathname = usePathname();

  return (
    <nav className="hidden lg:flex flex-col py-6 px-4 gap-4 bg-surface-container-low border-r border-outline-variant w-[280px] h-screen fixed left-0 top-0 z-50">
      <div className="px-4 mb-6">
        <div className="flex items-center gap-3 mb-2">
          <div className="w-10 h-10 rounded-lg bg-primary text-on-primary flex items-center justify-center text-title-lg font-bold shadow-md">M</div>
          <div>
            <h1 className="text-title-lg font-bold text-primary tracking-tight">Midsite</h1>
            <p className="text-label-sm font-label text-on-surface-variant">Enterprise Merchant</p>
          </div>
        </div>
      </div>

      <Link
        href="/products/new"
        className="mx-4 mb-4 bg-primary text-on-primary h-12 rounded-lg text-body-md font-medium hover:bg-tertiary transition-colors duration-200 flex items-center justify-center gap-2 shadow-sm"
      >
        <span className="material-symbols-outlined text-[20px]">add</span>
        Add New Product
      </Link>

      <div className="flex-1 flex flex-col gap-1">
        {NAV_ITEMS.map((item) => {
          const isActive = item.href === "/" ? pathname === "/" : pathname.startsWith(item.href);
          return (
            <Link
              key={item.href}
              href={item.href as never}
              className={`flex items-center gap-3 px-4 py-3 transition-all duration-200 ${
                isActive
                  ? "text-primary font-bold border-r-4 border-primary bg-primary-container/10 rounded-l-lg scale-[0.99]"
                  : "text-on-surface-variant hover:text-primary hover:bg-surface-container-highest rounded-lg"
              }`}
            >
              <span className="material-symbols-outlined" style={isActive ? { fontVariationSettings: "'FILL' 1" } : undefined}>{item.icon}</span>
              <span className="text-body-md">{item.label}</span>
            </Link>
          );
        })}
      </div>

      <div className="mt-auto flex flex-col gap-1 border-t border-outline-variant pt-4">
        <Link href="/help" className="flex items-center gap-3 px-4 py-3 text-on-surface-variant hover:text-primary hover:bg-surface-container-highest transition-colors duration-200 rounded-lg">
          <span className="material-symbols-outlined">help</span>
          <span className="text-body-md">Help Center</span>
        </Link>
      </div>
    </nav>
  );
}
