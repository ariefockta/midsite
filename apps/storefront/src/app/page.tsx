import { getTenantFromHeaders } from "@/lib/tenant";
import { fetchTenantBySubdomain, listPublishedProducts } from "@/lib/insforge";
import { StorefrontHeader } from "@/components/storefront-header";
import { StorefrontFooter } from "@/components/storefront-footer";
import { MarketingLanding } from "@/components/marketing-landing";
import { ThemeProvider } from "@/components/theme-provider";
import { StorefrontTemplate } from "@/components/templates";
import { getThemeForTenant } from "@/lib/theme";
import Link from "next/link";

export default async function HomePage() {
  const { tenantId, subdomain } = await getTenantFromHeaders();

  if (!subdomain || !tenantId) {
    return <MarketingLanding />;
  }

  const tenant = await fetchTenantBySubdomain(subdomain);
  if (!tenant) return <NotFoundTenant subdomain={subdomain} />;

  const products = await listPublishedProducts(tenant.id);
  const theme = await getThemeForTenant(tenant.id);

  return (
    <ThemeProvider primaryColor={theme.primaryColor} secondaryColor={theme.secondaryColor}>
      <StorefrontHeader tenantId={tenant.id} tenantName={tenant.name} />
      <main className="flex-grow flex flex-col items-center w-full">
        <StorefrontTemplate templateId={theme.templateId} tenantName={tenant.name} products={products} />
      </main>
      <StorefrontFooter tenantName={tenant.name} />
    </ThemeProvider>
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
    </main>
  );
}
