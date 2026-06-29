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
}

export async function StorefrontHeader({ tenantId, tenantName, content }: Props) {
  const cart = await readCart(tenantId);
  const count = cartCount(cart);
  const session = await getCustomerSession();

  const logoText = content?.navbar?.logoText || tenantName;
  const showShop = content?.navbar?.showShop !== false;
  const showFaq = content?.navbar?.showFaq !== false;
  const showTrack = content?.navbar?.showTrack !== false;

  return (
    <>
    <header className="fixed inset-x-0 top-0 z-40 bg-surface-container-lowest/95 backdrop-blur-md border-b border-outline-variant/30 shadow-nav">
      <div className="max-w-container mx-auto px-margin-mobile md:px-margin-desktop h-16 md:h-20 flex items-center justify-between">
        {/* Brand */}
        <Link
          href="/"
          className="text-title-lg md:text-headline-md text-primary font-bold tracking-tight"
        >
          {logoText}
        </Link>

        {/* Desktop Nav */}
        <nav className="hidden md:flex items-center gap-8 ml-8">
          <Link href="/" className="text-body-md text-on-surface-variant hover:text-primary transition-colors pb-1">
            Home
          </Link>
          {showShop && (
            <Link href="/shop" className="text-body-md text-on-surface-variant hover:text-primary transition-colors pb-1">
              Shop
            </Link>
          )}
          {showFaq && (
            <Link href="/faq" className="text-body-md text-on-surface-variant hover:text-primary transition-colors pb-1">
              FAQ
            </Link>
          )}
          {showTrack && !session && (
            <Link href="/track" className="text-body-md text-on-surface-variant hover:text-primary transition-colors pb-1">
              Lacak Pesanan
            </Link>
          )}
        </nav>

        <div className="flex-1" />

        {/* Actions */}
        <div className="flex items-center gap-1 md:gap-3">
          {/* Search */}
          <SearchButton />

          {/* Cart */}
          <Link
            href="/cart"
            className="text-on-surface-variant hover:text-primary hover:bg-surface-container p-2 rounded-full transition-all relative"
          >
            <span className="material-symbols-outlined text-[22px]">shopping_bag</span>
            {count > 0 && (
              <span className="absolute top-1 right-0.5 bg-secondary-container text-on-secondary-container text-[10px] font-bold h-4 w-4 rounded-full flex items-center justify-center border-2 border-surface-container-lowest">
                {count > 9 ? "9+" : count}
              </span>
            )}
          </Link>

          {/* Account */}
          <Link
            href={session ? "/account" : "/auth"}
            className="hidden md:flex text-on-surface-variant hover:text-primary hover:bg-surface-container p-2 rounded-full transition-all"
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
    />
    </>
  );
}
