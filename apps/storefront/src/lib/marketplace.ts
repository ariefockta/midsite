// Pemetaan marketplace -> ikon (Material Symbols) + label default + warna aksen.
// Dipakai storefront afiliasi untuk merender tombol per affiliate_link.
// Jika kolom `icon` pada baris affiliate_link berisi override, override menang.

import type { AffiliateMarketplace } from "@/lib/insforge";

export interface MarketplaceMeta {
  /** Material Symbols icon name (fallback default per marketplace). */
  icon: string;
  /** Label default kalau baris tidak menyimpan label sendiri. */
  defaultLabel: string;
  /** Kelas warna aksen Tailwind (background) untuk badge ikon. */
  accentClass: string;
}

const MARKETPLACE_META: Record<AffiliateMarketplace, MarketplaceMeta> = {
  shopee: { icon: "storefront", defaultLabel: "Shopee", accentClass: "bg-[#ee4d2d]" },
  tokopedia: { icon: "shopping_bag", defaultLabel: "Tokopedia", accentClass: "bg-[#42b549]" },
  lazada: { icon: "local_mall", defaultLabel: "Lazada", accentClass: "bg-[#0f146d]" },
  tiktok: { icon: "music_note", defaultLabel: "TikTok Shop", accentClass: "bg-[#010101]" },
  other: { icon: "link", defaultLabel: "Beli Sekarang", accentClass: "bg-primary" },
};

export function getMarketplaceMeta(marketplace: AffiliateMarketplace): MarketplaceMeta {
  return MARKETPLACE_META[marketplace] ?? MARKETPLACE_META.other;
}

/**
 * Resolusi ikon final untuk sebuah tombol afiliasi:
 * override `icon` dari baris menang; kalau kosong pakai default per marketplace.
 */
export function resolveAffiliateIcon(marketplace: AffiliateMarketplace, iconOverride: string): string {
  const override = iconOverride.trim();
  if (override) return override;
  return getMarketplaceMeta(marketplace).icon;
}

/** Label final: label baris kalau ada, kalau tidak label default marketplace. */
export function resolveAffiliateLabel(marketplace: AffiliateMarketplace, label: string): string {
  const trimmed = label.trim();
  if (trimmed) return trimmed;
  return getMarketplaceMeta(marketplace).defaultLabel;
}
