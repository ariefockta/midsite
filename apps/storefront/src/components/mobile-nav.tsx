"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

interface Props {
  showShop: boolean;
  showTrack: boolean;
  accountHref: string;
}

export function MobileNav({
  showShop,
  showTrack,
  accountHref,
}: Props) {
  const pathname = usePathname();
  const items = [
    { href: "/", icon: "home", label: "Beranda", show: true },
    { href: "/shop", icon: "storefront", label: "Produk", show: showShop },
    { href: "/track", icon: "local_shipping", label: "Lacak", show: showTrack },
    { href: accountHref, icon: "person", label: "Akun", show: true },
  ].filter((item) => item.show);

  return (
    <nav className="md:hidden fixed bottom-0 inset-x-0 z-50 bg-surface-container-lowest/95 backdrop-blur-md border-t border-outline-variant/30 shadow-[0_-6px_20px_rgba(0,0,0,0.08)] px-3 pt-1.5 pb-[max(0.45rem,env(safe-area-inset-bottom))]">
      <div className="mx-auto flex max-w-lg items-stretch justify-around">
        {items.map((item) => {
          const isActive = item.href === "/" ? pathname === "/" : pathname.startsWith(item.href);
          return (
            <Link
              key={`${item.href}-${item.label}`}
              href={item.href as never}
              className={`relative min-w-0 flex-1 flex flex-col items-center justify-center gap-0.5 rounded-xl px-2 py-1.5 text-[10px] font-semibold transition-colors ${
                isActive
                  ? "bg-primary-container text-on-primary-container"
                  : "text-on-surface-variant active:bg-surface-container"
              }`}
            >
              <span
                className="material-symbols-outlined text-[21px]"
                style={isActive ? { fontVariationSettings: "'FILL' 1" } : undefined}
              >
                {item.icon}
              </span>
              <span className="truncate max-w-full">{item.label}</span>
            </Link>
          );
        })}
      </div>
    </nav>
  );
}
