"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

interface Props {
  showShop: boolean;
  showTrack: boolean;
  accountHref: string;
  templateId?: string;
}

export function MobileNav({
  showShop,
  showTrack,
  accountHref,
  templateId = "lentera",
}: Props) {
  const pathname = usePathname();
  const style = getMobileNavStyle(templateId);
  const items = [
    { href: "/", icon: "home", label: "Beranda", show: true },
    { href: "/shop", icon: "storefront", label: "Produk", show: showShop },
    { href: "/track", icon: "local_shipping", label: "Lacak", show: showTrack },
    { href: accountHref, icon: "person", label: "Akun", show: true },
  ].filter((item) => item.show);

  return (
    <nav className={`md:hidden fixed bottom-0 inset-x-0 z-50 backdrop-blur-md border-t shadow-[0_-6px_20px_rgba(0,0,0,0.08)] px-3 pt-1.5 pb-[max(0.45rem,env(safe-area-inset-bottom))] ${style.shell}`}>
      <div className="mx-auto flex max-w-lg items-stretch justify-around">
        {items.map((item) => {
          const isProductPage = item.href === "/shop" && pathname.startsWith("/p/");
          const isActive = item.href === "/" ? pathname === "/" : pathname.startsWith(item.href) || isProductPage;
          return (
            <Link
              key={`${item.href}-${item.label}`}
              href={item.href as never}
              className={`relative min-w-0 flex-1 flex flex-col items-center justify-center gap-0.5 rounded-xl px-2 py-1.5 text-[10px] font-semibold transition-colors ${
                isActive
                  ? style.active
                  : style.idle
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

function getMobileNavStyle(templateId: string) {
  switch (templateId) {
    case "nusantara":
      return { shell: "bg-[#fff8ed]/95 border-[#8e4e14]/15", active: "bg-[#8e4e14] text-white", idle: "text-[#6f370d] active:bg-[#f4e4cc]" };
    case "kopi":
      return { shell: "bg-[#fbf5ee]/95 border-[#4a2c1a]/15", active: "bg-[#4a2c1a] text-white", idle: "text-[#6b4a36] active:bg-[#ead6c5]" };
    case "tekno":
      return { shell: "bg-[#070b12]/95 border-white/10", active: "bg-cyan-300 text-[#07111f]", idle: "text-white/65 active:bg-white/10" };
    case "alam":
      return { shell: "bg-[#f5fbf4]/95 border-[#2f7d32]/15", active: "bg-[#2f7d32] text-white", idle: "text-[#456447] active:bg-[#e7f3e2]" };
    default:
      return { shell: "bg-surface-container-lowest/95 border-outline-variant/30", active: "bg-primary-container text-on-primary-container", idle: "text-on-surface-variant active:bg-surface-container" };
  }
}
