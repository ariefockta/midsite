import Link from "next/link";
import { readCart, cartCount } from "@/lib/cart-store";
import { getCustomerSession } from "@/lib/customer-session";
import type { ContentSettings } from "@/lib/theme";
import { MobileNav } from "./mobile-nav";
import { SearchButton } from "./search-button";

interface Props {
  tenantId: string;
  tenantName: string;
  content?: ContentSettings;
  templateId?: string;
  planId?: string;
  logoUrl?: string | null;
}

export async function StorefrontHeader({ tenantId, tenantName, content, templateId = "lentera", planId, logoUrl }: Props) {
  const cart = await readCart(tenantId);
  const count = cartCount(cart);
  const session = await getCustomerSession();
  const style = getHeaderStyle(templateId);

  const logoText = content?.navbar?.logoText || tenantName;
  const showShop = content?.navbar?.showShop !== false;
  const showFaq = content?.navbar?.showFaq !== false;
  // ponytail: Starter has no checkout/payment, so tracking is irrelevant
  const showTrack = planId === "starter" ? false : content?.navbar?.showTrack !== false;

  return (
    <>
    <header className={`fixed inset-x-0 top-0 z-40 backdrop-blur-md border-b shadow-nav ${style.shell}`}>
      <div className="max-w-container mx-auto px-margin-mobile md:px-margin-desktop h-16 md:h-20 flex items-center justify-between">
        {/* Brand */}
        <Link
          href="/"
          className={`text-title-lg md:text-headline-md font-bold tracking-tight ${style.brand}`}
        >
          {logoUrl ? (
            <img src={logoUrl} alt={logoText} className="h-8 md:h-10 w-auto object-contain" />
          ) : (
            logoText
          )}
        </Link>

        {/* Desktop Nav */}
        <nav className="hidden md:flex items-center gap-8 ml-8">
          <Link href="/" className={`text-body-md transition-colors pb-1 ${style.navLink}`}>
            Home
          </Link>
          {showShop && (
            <Link href="/shop" className={`text-body-md transition-colors pb-1 ${style.navLink}`}>
              Shop
            </Link>
          )}
          {showFaq && (
            <Link href="/faq" className={`text-body-md transition-colors pb-1 ${style.navLink}`}>
              FAQ
            </Link>
          )}
          {showTrack && !session && (
            <Link href="/track" className={`text-body-md transition-colors pb-1 ${style.navLink}`}>
              Lacak Pesanan
            </Link>
          )}
        </nav>

        <div className="flex-1" />

        {/* Actions */}
        <div className="flex items-center gap-1 md:gap-3">
          {/* Search */}
          <SearchButton />

          {/* Cart — hidden for Starter (WhatsApp only) */}
          {planId !== "starter" && (
          <Link
            href="/cart"
            className={`p-2 rounded-full transition-all relative ${style.iconButton}`}
          >
            <span className="material-symbols-outlined text-[22px]">shopping_bag</span>
            {count > 0 && (
              <span className={`absolute top-1 right-0.5 text-[10px] font-bold h-4 w-4 rounded-full flex items-center justify-center border-2 ${style.badge}`}>
                {count > 9 ? "9+" : count}
              </span>
            )}
          </Link>
          )}

          {/* Account */}
          <Link
            href={session ? "/account" : "/auth"}
            className={`hidden md:flex p-2 rounded-full transition-all ${style.iconButton}`}
          >
            <span className="material-symbols-outlined text-[22px]">person</span>
          </Link>
        </div>
      </div>
    </header>
    <div className="h-16 md:h-20" aria-hidden="true" />
    <MobileNav
      showShop={showShop}
      showTrack={showTrack && !session}
      accountHref={session ? "/account/orders" : "/auth"}
      templateId={templateId}
    />
    </>
  );
}

function getHeaderStyle(templateId: string) {
  switch (templateId) {
    case "nusantara":
      return {
        shell: "bg-[#fff8ed]/95 border-[#8e4e14]/15",
        brand: "text-[#8e4e14]",
        navLink: "text-[#6f370d]/80 hover:text-[#8e4e14]",
        iconButton: "text-[#6f370d]/80 hover:text-[#8e4e14] hover:bg-[#f4e4cc]",
        badge: "bg-[#8e4e14] text-white border-[#fff8ed]",
      };
    case "kopi":
      return {
        shell: "bg-[#fbf5ee]/95 border-[#4a2c1a]/15",
        brand: "text-[#4a2c1a]",
        navLink: "text-[#6b4a36] hover:text-[#4a2c1a]",
        iconButton: "text-[#6b4a36] hover:text-[#4a2c1a] hover:bg-[#ead6c5]",
        badge: "bg-[#4a2c1a] text-white border-[#fbf5ee]",
      };
    case "tekno":
      return {
        shell: "bg-[#070b12]/95 border-white/10",
        brand: "text-cyan-300",
        navLink: "text-white/65 hover:text-cyan-300",
        iconButton: "text-white/65 hover:text-cyan-300 hover:bg-white/10",
        badge: "bg-cyan-300 text-[#07111f] border-[#070b12]",
      };
    case "alam":
      return {
        shell: "bg-[#f5fbf4]/95 border-[#2f7d32]/15",
        brand: "text-[#2f7d32]",
        navLink: "text-[#456447] hover:text-[#2f7d32]",
        iconButton: "text-[#456447] hover:text-[#2f7d32] hover:bg-[#e7f3e2]",
        badge: "bg-[#2f7d32] text-white border-[#f5fbf4]",
      };
    default:
      return {
        shell: "bg-surface-container-lowest/95 border-outline-variant/30",
        brand: "text-primary",
        navLink: "text-on-surface-variant hover:text-primary",
        iconButton: "text-on-surface-variant hover:text-primary hover:bg-surface-container",
        badge: "bg-secondary-container text-on-secondary-container border-surface-container-lowest",
      };
  }
}
