import Link from "next/link";
import type { ContentSettings } from "@/lib/theme";

interface Props {
  tenantName: string;
  hideBranding?: boolean;
  content?: ContentSettings;
}

export function StorefrontFooter({ tenantName, hideBranding = false, content }: Props) {
  const description = content?.footer?.description || (
    hideBranding
      ? "Toko online premium dengan sentuhan Nusantara."
      : "Toko online premium dengan sentuhan Nusantara. Ditenagai oleh Midsite."
  );
  const contactEmail = content?.footer?.email || "support@midsite.id";
  const contactPhone = content?.footer?.phone || "";
  const showBranding = content?.footer?.showBranding !== false && !hideBranding;
  const showShop = content?.navbar?.showShop !== false;
  const showFaq = content?.navbar?.showFaq !== false;
  const showTrack = content?.navbar?.showTrack !== false;

  return (
    <footer className="bg-surface-container-high border-t border-outline-variant/30 pt-12 pb-28 md:pt-20 md:pb-12 mt-auto">
      <div className="max-w-container mx-auto px-margin-mobile md:px-margin-desktop flex flex-col gap-12 md:gap-16">
        <div className="grid grid-cols-1 md:grid-cols-3 gap-10 md:gap-8">
          <div className="flex flex-col gap-4 md:col-span-1">
            <Link href="/" className="text-title-lg text-primary font-bold">
              {tenantName}
            </Link>
            <p className="text-body-md text-on-surface-variant">
              {description}
            </p>
          </div>

          <div className="flex flex-col gap-3">
            <h4 className="text-label-sm font-label uppercase tracking-wider text-on-surface-variant">
              Menu
            </h4>
            <Link href="/" className="text-body-md text-on-surface hover:text-primary transition-colors">
              Home
            </Link>
            {showShop && (
              <Link href="/shop" className="text-body-md text-on-surface hover:text-primary transition-colors">
                Shop
              </Link>
            )}
            {showFaq && (
              <Link href="/faq" className="text-body-md text-on-surface hover:text-primary transition-colors">
                FAQ
              </Link>
            )}
            {showTrack && (
              <Link href="/track" className="text-body-md text-on-surface hover:text-primary transition-colors">
                Lacak Pesanan
              </Link>
            )}
          </div>

          <div className="flex flex-col gap-3">
            <h4 className="text-label-sm font-label uppercase tracking-wider text-on-surface-variant">
              Hubungi
            </h4>
            <p className="text-body-md text-on-surface-variant">
              {contactEmail}
            </p>
            {contactPhone && (
              <p className="text-body-md text-on-surface-variant">
                {contactPhone}
              </p>
            )}
          </div>
        </div>

        <div className="border-t border-outline-variant/30 pt-6 flex flex-col md:flex-row justify-between items-center gap-4">
          <p className="text-label-sm font-label text-on-surface-variant">
            © 2026 {tenantName}.{" "}
            {showBranding && (
              <>
                Ditenagai oleh{" "}
                <a href="https://midsite.id" className="text-primary hover:underline">
                  Midsite
                </a>
              </>
            )}
          </p>
          <div className="flex gap-4">
            <span className="material-symbols-outlined text-[20px] text-on-surface-variant">
              credit_card
            </span>
            <span className="material-symbols-outlined text-[20px] text-on-surface-variant">
              local_shipping
            </span>
            <span className="material-symbols-outlined text-[20px] text-on-surface-variant">
              verified_user
            </span>
          </div>
        </div>
      </div>
    </footer>
  );
}
