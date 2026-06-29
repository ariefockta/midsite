"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { LogoutButton } from "./logout-button";

const ITEMS = [
  { href: "/account/profile", icon: "person", label: "Profil" },
  { href: "/account/orders", icon: "receipt_long", label: "Pesanan" },
  { href: "/account/addresses", icon: "location_on", label: "Alamat" },
  { href: "/account/vouchers", icon: "sell", label: "Voucher" },
  { href: "/account/wishlist", icon: "favorite", label: "Wishlist" },
];

export function AccountNav({ name, email }: { name: string; email: string }) {
  const pathname = usePathname();
  return (
    <aside className="rounded-2xl border border-outline-variant/20 bg-surface-container-lowest p-4 shadow-card lg:sticky lg:top-28 lg:p-6">
      <div className="mb-5 flex items-center gap-3">
        <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-full bg-primary text-on-primary">
          <span className="material-symbols-outlined">person</span>
        </div>
        <div className="min-w-0">
          <p className="truncate text-body-lg font-semibold text-on-surface">{name || "Customer"}</p>
          <p className="truncate text-body-sm text-on-surface-variant">{email}</p>
        </div>
      </div>
      <nav className="grid grid-cols-3 gap-2 sm:grid-cols-5 lg:block lg:space-y-1">
        {ITEMS.map((item) => {
          const active = pathname === item.href;
          return (
            <Link
              key={item.href}
              href={item.href as never}
              className={`flex min-w-0 flex-col items-center justify-center gap-1 rounded-xl px-2 py-2.5 text-center text-label-sm transition-colors lg:flex-row lg:justify-start lg:gap-3 lg:px-4 lg:py-3 lg:text-left lg:text-body-md ${
                active ? "bg-primary text-on-primary font-semibold" : "text-on-surface-variant hover:bg-surface-container hover:text-primary"
              }`}
            >
              <span className="material-symbols-outlined text-[20px]">{item.icon}</span>
              <span className="truncate">{item.label}</span>
            </Link>
          );
        })}
      </nav>
      <div className="mt-5 border-t border-outline-variant/20 pt-4">
        <LogoutButton />
      </div>
    </aside>
  );
}
