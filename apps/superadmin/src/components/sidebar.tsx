"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

const NAV_ITEMS = [
  { href: "/", icon: "dashboard", label: "Dashboard" },
  { href: "/merchants", icon: "storefront", label: "Merchant" },
  { href: "/subscriptions", icon: "credit_card", label: "Langganan" },
  { href: "/chats", icon: "chat", label: "Chat" },
];

export function Sidebar() {
  const pathname = usePathname();

  return (
    <nav className="hidden lg:flex flex-col py-6 px-4 bg-surface-container-low border-r border-outline-variant w-[260px] h-screen fixed left-0 top-0 z-50">
      {/* Brand */}
      <div className="px-4 mb-8">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-tertiary text-on-tertiary flex items-center justify-center text-title-lg font-bold shadow-md">M</div>
          <div>
            <h1 className="text-title-md font-bold text-on-surface">Midsite</h1>
            <p className="text-label-sm text-on-surface-variant">Super Admin</p>
          </div>
        </div>
      </div>

      {/* Nav */}
      <div className="flex-1 flex flex-col gap-1">
        {NAV_ITEMS.map((item) => {
          const isActive = item.href === "/" ? pathname === "/" : pathname.startsWith(item.href);
          return (
            <Link
              key={item.href}
              href={item.href as never}
              className={`flex items-center gap-3 px-4 py-3 rounded-lg transition-all duration-200 ${
                isActive
                  ? "bg-tertiary/10 text-tertiary font-semibold"
                  : "text-on-surface-variant hover:text-on-surface hover:bg-surface-container-highest"
              }`}
            >
              <span className="material-symbols-outlined text-[22px]" style={isActive ? { fontVariationSettings: "'FILL' 1" } : undefined}>{item.icon}</span>
              <span className="text-body-md">{item.label}</span>
            </Link>
          );
        })}
      </div>

      {/* Logout */}
      <div className="mt-auto border-t border-outline-variant pt-4">
        <a href="/logout" className="flex items-center gap-3 px-4 py-3 text-error hover:bg-error-container/10 rounded-lg transition-all">
          <span className="material-symbols-outlined text-[22px]">logout</span>
          <span className="text-body-md">Logout</span>
        </a>
      </div>
    </nav>
  );
}
