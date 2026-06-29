import Link from "next/link";
import { MarketingLanding } from "@/components/marketing-landing";
import { StorefrontFooter } from "@/components/storefront-footer";
import { StorefrontHeader } from "@/components/storefront-header";
import { StorefrontTemplate } from "@/components/templates";
import { fetchTenantBySubdomain, listActiveVouchers, listPublishedProducts } from "@/lib/insforge";
import { getTenantFromHeaders } from "@/lib/tenant";
import { getThemeForTenant } from "@/lib/theme";

export default async function HomePage() {
  const { tenantId, subdomain } = await getTenantFromHeaders();

  if (!subdomain) {
    return <MarketingLanding />;
  }

  if (!tenantId) return <NotFoundTenant subdomain={subdomain} />;

  const tenant = await fetchTenantBySubdomain(subdomain);
  if (!tenant) return <NotFoundTenant subdomain={subdomain} />;

  const products = await listPublishedProducts(tenant.id);
  const vouchers = await listActiveVouchers(tenant.id);
  const theme = await getThemeForTenant(tenant.id);

  return (
    <>
      <StorefrontHeader tenantId={tenant.id} tenantName={tenant.name} content={theme.content} />
      <main className="flex-grow flex flex-col items-center w-full">
        <StorefrontTemplate
          templateId={theme.templateId}
          tenantName={tenant.name}
          products={products}
          vouchers={vouchers}
          content={theme.content}
        />
      </main>
      <StorefrontFooter tenantName={tenant.name} content={theme.content} />
    </>
  );
}

function NotFoundTenant({ subdomain }: { subdomain: string }) {
  return (
    <main className="flex-grow flex flex-col items-center justify-center px-margin-mobile py-20">
      <span className="material-symbols-outlined text-[64px] text-outline-variant">storefront</span>
      <h1 className="mt-4 text-headline-md text-on-surface">Toko tidak ditemukan</h1>
      <p className="mt-2 text-body-lg text-on-surface-variant">
        Subdomain <strong>{subdomain}</strong> belum terdaftar di Midsite.
      </p>
      <Link href="/" className="mt-6 text-primary hover:underline">
        Kembali ke Midsite
      </Link>
    </main>
  );
}
