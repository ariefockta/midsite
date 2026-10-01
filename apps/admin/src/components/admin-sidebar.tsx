"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useLocale } from "./locale-provider";
import { useSidebar } from "./sidebar-context";
import type { TranslationKey } from "@midsite/shared/i18n";

export const ADMIN_NAV_ITEMS: Array<{ href: string; icon: string; labelKey: TranslationKey }> = [
  { href: "/", icon: "dashboard", labelKey: "nav.dashboard" },
  { href: "/products", icon: "inventory_2", labelKey: "nav.products" },
  { href: "/products/categories", icon: "category", labelKey: "nav.productCategories" },
  { href: "/orders", icon: "shopping_cart", labelKey: "nav.orders" },
  { href: "/customers", icon: "group", labelKey: "nav.customers" },
  { href: "/chat", icon: "chat", labelKey: "nav.chat" },
  { href: "/staff", icon: "group", labelKey: "nav.staff" },
  { href: "/vouchers", icon: "sell", labelKey: "nav.voucher" },
  { href: "/payments", icon: "payments", labelKey: "nav.payments" },
  { href: "/editor", icon: "palette", labelKey: "nav.storefront" },
  { href: "/landing-editor", icon: "web", labelKey: "nav.landingEditor" },
  { href: "/analytics", icon: "analytics", labelKey: "nav.analytics" },
  { href: "/balance", icon: "account_balance_wallet", labelKey: "nav.balance" },
  { href: "/billing", icon: "credit_card", labelKey: "nav.billing" },
];

export function AdminSidebar({ hiddenPaths = [] }: { hiddenPaths?: string[] }) {
  const pathname = usePathname();
  const { t } = useLocale();
  const { collapsed, toggle } = useSidebar();

  const visibleItems = ADMIN_NAV_ITEMS.filter((item) => !hiddenPaths.includes(item.href));

  return (
    <nav className={`hidden lg:flex flex-col py-4 bg-surface-container-low border-r border-outline-variant/50 h-screen fixed left-0 top-0 z-50 transition-all duration-300 ${collapsed ? "w-[72px] px-2" : "w-[240px] px-3"}`}>
      {/* Header + Collapse toggle */}
      <div className={`flex items-center ${collapsed ? "justify-center" : "justify-between"} mb-4 px-2`}>
        {!collapsed && (
          <img src="/images/logo.png" alt="Midsite" className="h-7 mix-blend-multiply" />
        )}
        <button
          onClick={toggle}
          className="w-8 h-8 rounded-lg flex items-center justify-center text-on-surface-variant hover:bg-surface-container-highest hover:text-primary transition-all"
          title={collapsed ? "Expand sidebar" : "Collapse sidebar"}
        >
          <span className="material-symbols-outlined text-[20px]">
            {collapsed ? "menu" : "menu_open"}
          </span>
        </button>
      </div>

      {/* Nav Items */}
      <div className="flex-1 flex flex-col gap-0.5 mt-2">
        {visibleItems.map((item) => {
          const isActive =
            item.href === "/"
              ? pathname === "/"
                : item.href === "/products"
                ? pathname === "/products" || pathname === "/products/new" || /^\/products\/(?!categories(?:\/|$))[^/]+$/.test(pathname)
                : pathname.startsWith(item.href);
          return (
            <Link
              key={item.href}
              href={item.href as never}
              title={collapsed ? t(item.labelKey) : undefined}
              className={`flex items-center gap-3 h-10 rounded-lg transition-all duration-150 ${collapsed ? "justify-center px-0" : "px-3"} ${
                isActive
                  ? "bg-primary/10 text-primary font-semibold"
                  : "text-on-surface-variant hover:text-primary hover:bg-surface-container-highest"
              }`}
            >
              <span className="material-symbols-outlined text-[20px]" style={isActive ? { fontVariationSettings: "'FILL' 1" } : undefined}>{item.icon}</span>
              {!collapsed && <span className="text-body-md">{t(item.labelKey)}</span>}
            </Link>
          );
        })}
      </div>
    </nav>
  );
}



