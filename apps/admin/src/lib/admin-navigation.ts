import type { TranslationKey } from "@midsite/shared/i18n";

export interface AdminNavItem {
  href: string;
  icon: string;
  labelKey: TranslationKey;
}

export interface AdminNavGroup {
  id: string;
  labelKey: TranslationKey;
  icon: string;
  collapsible: boolean;
  items: AdminNavItem[];
}

export const ADMIN_NAV_GROUPS: AdminNavGroup[] = [
  {
    id: "overview",
    labelKey: "nav.group.overview",
    icon: "dashboard",
    collapsible: false,
    items: [{ href: "/", icon: "dashboard", labelKey: "nav.dashboard" }],
  },
  {
    id: "operations",
    labelKey: "nav.group.operations",
    icon: "store",
    collapsible: false,
    items: [
      { href: "/products", icon: "inventory_2", labelKey: "nav.products" },
      { href: "/products/categories", icon: "category", labelKey: "nav.productCategories" },
      { href: "/orders", icon: "shopping_cart", labelKey: "nav.orders" },
      { href: "/customers", icon: "group", labelKey: "nav.customers" },
      { href: "/chat", icon: "chat", labelKey: "nav.chat" },
      { href: "/staff", icon: "group", labelKey: "nav.staff" },
      { href: "/vouchers", icon: "sell", labelKey: "nav.voucher" },
      { href: "/payments", icon: "payments", labelKey: "nav.payments" },
    ],
  },
  {
    id: "storefront",
    labelKey: "nav.group.storefront",
    icon: "storefront",
    collapsible: true,
    items: [
      { href: "/editor", icon: "palette", labelKey: "nav.storefront" },
      { href: "/landing-editor", icon: "web", labelKey: "nav.landingEditor" },
    ],
  },
  {
    id: "business",
    labelKey: "nav.group.business",
    icon: "insights",
    collapsible: true,
    items: [
      { href: "/analytics", icon: "analytics", labelKey: "nav.analytics" },
      { href: "/balance", icon: "account_balance_wallet", labelKey: "nav.balance" },
      { href: "/billing", icon: "credit_card", labelKey: "nav.billing" },
    ],
  },
];

export const ADMIN_NAV_ITEMS = ADMIN_NAV_GROUPS.flatMap((group) => group.items);
