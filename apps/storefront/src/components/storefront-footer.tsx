import Link from "next/link";
import type { ContentSettings } from "@/lib/theme";

interface Props {
  tenantName: string;
  hideBranding?: boolean;
  content?: ContentSettings;
  templateId?: string;
  planId?: string;
}

export function StorefrontFooter({ tenantName, hideBranding = false, content, templateId = "lentera", planId }: Props) {
  const style = getFooterStyle(templateId);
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
  // ponytail: Starter has no tracking
  const showTrack = planId === "starter" ? false : content?.navbar?.showTrack !== false;

  return (
    <footer className={`mt-auto border-t pb-28 pt-12 md:pb-12 md:pt-20 ${style.shell}`}>
      <div className="mx-auto flex max-w-container flex-col gap-12 px-margin-mobile md:gap-16 md:px-margin-desktop">
        <div className="grid grid-cols-1 gap-10 md:grid-cols-3 md:gap-8">
          <div className="flex flex-col gap-4 md:col-span-1">
            <Link href="/" className={`text-title-lg font-bold ${style.brand}`}>
              {tenantName}
            </Link>
            <p className={`text-body-md ${style.muted}`}>{description}</p>
          </div>

          <div className="flex flex-col gap-3">
            <h4 className={`text-label-sm font-label uppercase tracking-wider ${style.muted}`}>Menu</h4>
            <FooterLink href="/" label="Home" className={style.link} />
            {showShop && <FooterLink href="/shop" label="Shop" className={style.link} />}
            {showFaq && <FooterLink href="/faq" label="FAQ" className={style.link} />}
            {showTrack && <FooterLink href="/track" label="Lacak Pesanan" className={style.link} />}
          </div>

          <div className="flex flex-col gap-3">
            <h4 className={`text-label-sm font-label uppercase tracking-wider ${style.muted}`}>Hubungi</h4>
            <p className={`text-body-md ${style.muted}`}>{contactEmail}</p>
            {contactPhone && <p className={`text-body-md ${style.muted}`}>{contactPhone}</p>}
          </div>
        </div>

        <div className={`flex flex-col items-center justify-between gap-4 border-t pt-6 md:flex-row ${style.divider}`}>
          <p className={`text-label-sm font-label ${style.muted}`}>
            © 2026 {tenantName}.{" "}
            {showBranding && (
              <>
                Ditenagai oleh{" "}
                <a href="https://midsite.id" className={`${style.brand} hover:underline`}>
                  Midsite
                </a>
              </>
            )}
          </p>
          <div className="flex gap-4">
            {["credit_card", "local_shipping", "verified_user"].map((icon) => (
              <span key={icon} className={`material-symbols-outlined text-[20px] ${style.muted}`}>
                {icon}
              </span>
            ))}
          </div>
        </div>
      </div>
    </footer>
  );
}

function FooterLink({ href, label, className }: { href: string; label: string; className: string }) {
  return (
    <Link href={href as never} className={`text-body-md transition-colors ${className}`}>
      {label}
    </Link>
  );
}

function getFooterStyle(templateId: string) {
  switch (templateId) {
    case "nusantara":
      return {
        shell: "bg-[#4d2509] border-[#8e4e14]/30 text-white",
        brand: "text-[#f7c889]",
        muted: "text-white/68",
        link: "text-white hover:text-[#f7c889]",
        divider: "border-white/12",
      };
    case "kopi":
      return {
        shell: "bg-[#4a2c1a] border-[#b77946]/25 text-white",
        brand: "text-[#f0c7a1]",
        muted: "text-white/68",
        link: "text-white hover:text-[#f0c7a1]",
        divider: "border-white/12",
      };
    case "tekno":
      return {
        shell: "bg-[#020617] border-white/10 text-white",
        brand: "text-cyan-300",
        muted: "text-white/60",
        link: "text-white hover:text-cyan-300",
        divider: "border-white/10",
      };
    case "alam":
      return {
        shell: "bg-[#173d19] border-[#2f7d32]/30 text-white",
        brand: "text-[#cce8bd]",
        muted: "text-white/68",
        link: "text-white hover:text-[#cce8bd]",
        divider: "border-white/12",
      };
    default:
      return {
        shell: "bg-surface-container-high border-outline-variant/30 text-on-surface",
        brand: "text-primary",
        muted: "text-on-surface-variant",
        link: "text-on-surface hover:text-primary",
        divider: "border-outline-variant/30",
      };
  }
}
