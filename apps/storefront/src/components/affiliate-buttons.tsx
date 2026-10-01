// Tumpukan tombol afiliasi untuk halaman detail produk afiliasi.
// Satu tombol per baris affiliate_link, urut order_index (sudah diurut di data layer).
// Setiap tombol membuka url di tab baru dengan rel="noopener noreferrer sponsored".

import type { AffiliateLink } from "@/lib/insforge";
import { getMarketplaceMeta, resolveAffiliateIcon, resolveAffiliateLabel } from "@/lib/marketplace";

interface Props {
  links: AffiliateLink[];
}

export function AffiliateButtons({ links }: Props) {
  if (!links.length) {
    return (
      <p className="rounded-2xl border border-outline-variant/30 bg-surface-container-low p-5 text-body-md text-on-surface-variant">
        Belum ada tautan pembelian untuk produk ini.
      </p>
    );
  }

  return (
    <div className="flex flex-col gap-3">
      {links.map((link) => {
        const meta = getMarketplaceMeta(link.marketplace);
        const icon = resolveAffiliateIcon(link.marketplace, link.icon);
        const label = resolveAffiliateLabel(link.marketplace, link.label);
        return (
          <a
            key={link.id}
            href={link.url}
            target="_blank"
            rel="noopener noreferrer sponsored"
            className="group flex items-center gap-4 rounded-2xl border border-outline-variant/30 bg-surface-container-lowest p-4 shadow-card transition-all hover:border-primary hover:shadow-card-hover"
          >
            <span
              className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-xl text-white ${meta.accentClass}`}
            >
              <span className="material-symbols-outlined text-[22px]">{icon}</span>
            </span>
            <span className="flex flex-col">
              <span className="text-body-lg font-semibold text-on-surface">{label}</span>
              <span className="text-label-sm text-on-surface-variant capitalize">{link.marketplace}</span>
            </span>
            <span className="material-symbols-outlined ml-auto text-on-surface-variant transition-transform group-hover:translate-x-1">
              open_in_new
            </span>
          </a>
        );
      })}
    </div>
  );
}
