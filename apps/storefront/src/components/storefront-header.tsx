import Link from "next/link";
import { readCart, cartCount } from "@/lib/cart-store";

interface Props {
  tenantId: string;
  tenantName: string;
}

export async function StorefrontHeader({ tenantId, tenantName }: Props) {
  const cart = await readCart(tenantId);
  const count = cartCount(cart);

  return (
    <header className="bg-surface-container-lowest sticky top-0 z-50 border-b border-outline-variant/30 shadow-nav">
      <div className="max-w-container mx-auto px-margin-mobile md:px-margin-desktop h-20 flex items-center justify-between">
        {/* Mobile menu */}
        <button className="md:hidden text-on-surface hover:text-primary transition-colors p-2 -ml-2 rounded-full hover:bg-surface-container">
          <span className="material-symbols-outlined">menu</span>
        </button>

        {/* Brand */}
        <Link
          href="/"
          className="text-title-lg md:text-headline-md text-primary font-bold tracking-tight"
        >
          {tenantName}
        </Link>

        {/* Desktop Nav */}
        <nav className="hidden md:flex items-center gap-8 ml-8">
          <Link href="/" className="text-body-md text-primary font-semibold border-b-2 border-primary pb-1">
            Home
          </Link>
          <Link href="/shop" className="text-body-md text-on-surface-variant hover:text-primary transition-colors pb-1">
            Shop
          </Link>
          <Link href="/track" className="text-body-md text-on-surface-variant hover:text-primary transition-colors pb-1">
            Lacak Pesanan
          </Link>
        </nav>

        <div className="flex-1" />

        {/* Actions */}
        <div className="flex items-center gap-2 md:gap-4">
          {/* Search */}
          <button className="text-on-surface-variant hover:text-primary hover:bg-surface-container p-2 rounded-full transition-all">
            <span className="material-symbols-outlined">search</span>
          </button>

          {/* Language toggle */}
          <div className="hidden md:flex items-center gap-1 text-body-md text-on-surface-variant px-2 border-l border-outline-variant/50">
            <span className="text-primary font-semibold">ID</span>
            <span className="text-outline-variant">/</span>
            <span className="hover:text-primary cursor-pointer transition-colors">EN</span>
          </div>

          {/* Cart */}
          <Link
            href="/cart"
            className="text-on-surface-variant hover:text-primary hover:bg-surface-container p-2 rounded-full transition-all relative"
          >
            <span className="material-symbols-outlined">shopping_bag</span>
            {count > 0 && (
              <span className="absolute top-1.5 right-1 bg-secondary-container text-on-secondary-container text-[10px] font-bold h-4 w-4 rounded-full flex items-center justify-center border-2 border-surface-container-lowest">
                {count > 9 ? "9+" : count}
              </span>
            )}
          </Link>

          {/* Account */}
          <button className="hidden md:flex text-on-surface-variant hover:text-primary hover:bg-surface-container p-2 rounded-full transition-all">
            <span className="material-symbols-outlined">person</span>
          </button>
        </div>
      </div>
    </header>
  );
}
