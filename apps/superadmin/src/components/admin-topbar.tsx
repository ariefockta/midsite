"use client";

import { usePathname } from "next/navigation";
import Link from "next/link";

const TITLES: Record<string, string> = {
  "/": "Dashboard Platform",
  "/merchants": "Manajemen Merchant",
  "/customers": "Pelanggan Platform",
  "/subscriptions": "Langganan",
  "/disbursements": "Disbursement",
  "/plans": "Paket & Kuota",
  "/demo": "Demo Store",
  "/chats": "Live Support Merchant",
  "/support": "Support",
  "/audit": "Audit Log",
  "/system": "Status Sistem",
  "/settings": "Pengaturan",
};

export function AdminTopbar() {
  const pathname = usePathname();

  return (
    <header className="fixed top-0 left-0 right-0 lg:left-[260px] z-40 bg-surface-container-lowest/95 backdrop-blur-md border-b border-outline-variant/30">
      <div className="flex items-center justify-between gap-4 px-4 md:px-6 h-16">
        <Link href="/" className="flex items-center gap-2 lg:hidden">
          <img src="/images/logo.png" alt="Midsite" className="h-6 mix-blend-multiply" />
          <span className="text-title-lg text-on-surface font-bold">Super Admin</span>
        </Link>
        <div className="hidden lg:block">
          <p className="text-body-lg font-semibold text-on-surface">
            {Object.entries(TITLES).find(([path]) => path === "/" ? pathname === "/" : pathname.startsWith(path))?.[1] ?? "Super Admin"}
          </p>
          <p className="text-label-sm text-on-surface-variant">Kontrol operasional Midsite</p>
        </div>
        <form action="/merchants" className="hidden md:block w-full max-w-sm">
          <div className="relative">
            <span className="material-symbols-outlined absolute left-3 top-1/2 -translate-y-1/2 text-[20px] text-on-surface-variant">search</span>
            <input name="q" placeholder="Cari merchant..." className="w-full rounded-full border border-outline-variant/40 bg-surface-container-low px-10 py-2 text-body-md outline-none focus:border-primary" />
          </div>
        </form>
        <div className="flex items-center gap-2">
          <Link href="/settings" aria-label="Pengaturan" className="flex h-10 w-10 items-center justify-center rounded-full hover:bg-surface-container">
            <span className="material-symbols-outlined text-on-surface-variant">settings</span>
          </Link>
        </div>
      </div>
    </header>
  );
}
