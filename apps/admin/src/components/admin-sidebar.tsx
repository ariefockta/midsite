"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useLocale } from "./locale-provider";
import { useSidebar } from "./sidebar-context";
import { ADMIN_NAV_GROUPS, ADMIN_NAV_ITEMS } from "@/lib/admin-navigation";

export { ADMIN_NAV_ITEMS } from "@/lib/admin-navigation";

export function AdminSidebar({ hiddenPaths = [] }: { hiddenPaths?: string[] }) {
  const pathname = usePathname();
  const { t } = useLocale();
  const { collapsed, toggle } = useSidebar();

  const visibleGroups = ADMIN_NAV_GROUPS
    .map((group) => ({ ...group, items: group.items.filter((item) => !hiddenPaths.includes(item.href)) }))
    .filter((group) => group.items.length > 0);

  const isActive = (item: (typeof ADMIN_NAV_ITEMS)[number]) =>
    item.href === "/"
      ? pathname === "/"
      : item.href === "/products"
        ? pathname === "/products" || pathname === "/products/new" || /^\/products\/(?!categories(?:\/|$))[^/]+$/.test(pathname)
        : pathname.startsWith(item.href);

  const renderItems = (items: typeof ADMIN_NAV_ITEMS) => items.map((item) => {
    const active = isActive(item);
    return (
      <Link
        key={item.href}
        href={item.href as never}
        title={collapsed ? t(item.labelKey) : undefined}
        aria-current={active ? "page" : undefined}
        className={`flex items-center gap-3 h-10 rounded-lg transition-colors duration-150 ${collapsed ? "justify-center px-0" : "px-3"} ${
          active
            ? "bg-primary/10 text-primary font-semibold"
            : "text-on-surface-variant hover:text-primary hover:bg-surface-container-highest"
        }`}
      >
        <span className="material-symbols-outlined text-[20px]" aria-hidden="true" style={active ? { fontVariationSettings: "'FILL' 1" } : undefined}>{item.icon}</span>
        <span className={collapsed ? "sr-only" : "text-body-md"}>{t(item.labelKey)}</span>
      </Link>
    );
  });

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

      <div className="mt-2 flex flex-1 flex-col gap-3 overflow-y-auto">
        {visibleGroups.map((group) => {
          const groupActive = group.items.some(isActive);
          if (group.collapsible) {
            return (
              <details key={group.id} open={groupActive || undefined} className="min-w-0">
                <summary
                  title={collapsed ? t(group.labelKey) : undefined}
                  className={`flex h-10 cursor-pointer list-none items-center gap-3 rounded-lg px-3 text-on-surface-variant hover:bg-surface-container-highest focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary [&::-webkit-details-marker]:hidden ${collapsed ? "justify-center px-0" : ""}`}
                >
                  <span className="material-symbols-outlined text-[20px]" aria-hidden="true">{group.icon}</span>
                  <span className={collapsed ? "sr-only" : "flex-1 text-body-md"}>{t(group.labelKey)}</span>
                  {!collapsed ? (
                    <span className="material-symbols-outlined text-[18px]" aria-hidden="true">expand_more</span>
                  ) : (
                    <span className="material-symbols-outlined text-[14px]" aria-hidden="true">expand_more</span>
                  )}
                </summary>
                <div role="group" aria-label={t(group.labelKey)} className="mt-1 flex flex-col gap-0.5">
                  {renderItems(group.items)}
                </div>
              </details>
            );
          }
          return (
            <section key={group.id} role="group" aria-label={t(group.labelKey)}>
              {!collapsed && <h2 className="mb-1 px-3 text-label-sm font-label text-on-surface-variant">{t(group.labelKey)}</h2>}
              <div className="flex flex-col gap-0.5">{renderItems(group.items)}</div>
            </section>
          );
        })}
      </div>
    </nav>
  );
}



