import Link from "next/link";

interface Props {
  tenantName: string;
  hideBranding?: boolean;
}

export function StorefrontFooter({ tenantName, hideBranding = false }: Props) {
  return (
    <footer className="bg-surface-container-high border-t border-outline-variant/30 pt-16 pb-8 md:pt-20 md:pb-12 mt-auto">
      <div className="max-w-container mx-auto px-margin-mobile md:px-margin-desktop flex flex-col gap-12 md:gap-16">
        <div className="grid grid-cols-1 md:grid-cols-4 gap-10 md:gap-8">
          {/* Brand */}
          <div className="flex flex-col gap-4 md:col-span-1">
            <Link href="/" className="text-title-lg text-primary font-bold">
              {tenantName}
            </Link>
            <p className="text-body-md text-on-surface-variant">
              {hideBranding
                ? "Toko online premium dengan sentuhan Nusantara."
                : "Toko online premium dengan sentuhan Nusantara. Ditenagai oleh Midsite."}
            </p>
          </div>

          {/* Shop */}
          <div className="flex flex-col gap-3">
            <h4 className="text-label-sm font-label uppercase tracking-wider text-on-surface-variant">
              Belanja
            </h4>
            <Link href="/" className="text-body-md text-on-surface hover:text-primary transition-colors">
              Semua Produk
            </Link>
            <Link href="/" className="text-body-md text-on-surface hover:text-primary transition-colors">
              Koleksi Baru
            </Link>
            <Link href="/" className="text-body-md text-on-surface hover:text-primary transition-colors">
              Best Seller
            </Link>
          </div>

          {/* Info */}
          <div className="flex flex-col gap-3">
            <h4 className="text-label-sm font-label uppercase tracking-wider text-on-surface-variant">
              Informasi
            </h4>
            <Link href="/" className="text-body-md text-on-surface hover:text-primary transition-colors">
              Tentang Kami
            </Link>
            <Link href="/" className="text-body-md text-on-surface hover:text-primary transition-colors">
              Kebijakan Privasi
            </Link>
            <Link href="/" className="text-body-md text-on-surface hover:text-primary transition-colors">
              Syarat & Ketentuan
            </Link>
          </div>

          {/* Contact */}
          <div className="flex flex-col gap-3">
            <h4 className="text-label-sm font-label uppercase tracking-wider text-on-surface-variant">
              Hubungi
            </h4>
            <p className="text-body-md text-on-surface-variant">
              support@midsite.id
            </p>
            <div className="flex gap-3 mt-2">
              <span className="material-symbols-outlined text-on-surface-variant hover:text-primary cursor-pointer transition-colors">
                mail
              </span>
              <span className="material-symbols-outlined text-on-surface-variant hover:text-primary cursor-pointer transition-colors">
                chat
              </span>
            </div>
          </div>
        </div>

        {/* Bottom */}
        <div className="border-t border-outline-variant/30 pt-6 flex flex-col md:flex-row justify-between items-center gap-4">
          <p className="text-label-sm font-label text-on-surface-variant">
            © 2025 {tenantName}.{" "}
            {!hideBranding && (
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
