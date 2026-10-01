import Link from "next/link";
import { MarketingLanding } from "@/components/marketing-landing";
import { StorefrontFooter } from "@/components/storefront-footer";
import { StorefrontHeader } from "@/components/storefront-header";
import { StorefrontTemplate } from "@/components/templates";
import { AffiliateHome } from "@/components/affiliate-home";
import { DropshipHome } from "@/components/dropship-home";
import { fetchTenantBySubdomain, listActiveVouchers, listAffiliateLinksForProducts, listPublishedProducts } from "@/lib/insforge";
import { getTenantFromHeaders } from "@/lib/tenant";
import { getThemeForTenant } from "@/lib/theme";
import { getTenantPlanId } from "@/lib/tenant-plan";

export default async function HomePage() {
  const { tenantId, subdomain } = await getTenantFromHeaders();

  if (!subdomain) {
    return <MarketingLanding />;
  }

  if (!tenantId) return <NotFoundTenant subdomain={subdomain} />;

  const tenant = await fetchTenantBySubdomain(subdomain);
  if (!tenant) return <NotFoundTenant subdomain={subdomain} />;

  // Toko afiliasi: grid link-hub, tanpa harga/cart. Alur ecommerce di bawah tetap utuh.
  if (tenant.store_type === "affiliate") {
    const [products, theme, planId] = await Promise.all([
      listPublishedProducts(tenant.id),
      getThemeForTenant(tenant.id),
      getTenantPlanId(tenant.id),
    ]);
    const linksByProduct = await listAffiliateLinksForProducts(products.map((p) => p.id));
    return (
      <>
        <StorefrontHeader tenantId={tenant.id} tenantName={tenant.name} content={theme.content} templateId={theme.templateId} planId={planId} logoUrl={theme.logoUrl} />
        <main className="flex-grow flex flex-col items-center w-full">
          <AffiliateHome tenantName={tenant.name} products={products} linksByProduct={linksByProduct} />
        </main>
        <StorefrontFooter tenantName={tenant.name} content={theme.content} templateId={theme.templateId} planId={planId} />
      </>
    );
  }

  // Toko dropship: grid kartu produk menuju landing page masing-masing.
  // Alur ecommerce di bawah tetap utuh.
  if (tenant.store_type === "dropship") {
    const [products, theme, planId] = await Promise.all([
      listPublishedProducts(tenant.id),
      getThemeForTenant(tenant.id),
      getTenantPlanId(tenant.id),
    ]);
    return (
      <>
        <StorefrontHeader tenantId={tenant.id} tenantName={tenant.name} content={theme.content} templateId={theme.templateId} planId={planId} logoUrl={theme.logoUrl} />
        <main className="flex-grow flex flex-col items-center w-full">
          <DropshipHome tenantName={tenant.name} products={products} />
        </main>
        <StorefrontFooter tenantName={tenant.name} content={theme.content} templateId={theme.templateId} planId={planId} />
      </>
    );
  }

  const products = await listPublishedProducts(tenant.id);
  const vouchers = await listActiveVouchers(tenant.id);
  const theme = await getThemeForTenant(tenant.id);
  const planId = await getTenantPlanId(tenant.id);
  const isLandingPage = theme.templateId === "landingpage";

  return (
    <>
      {!isLandingPage && <StorefrontHeader tenantId={tenant.id} tenantName={tenant.name} content={theme.content} templateId={theme.templateId} planId={planId} logoUrl={theme.logoUrl} />}
      <main className="flex-grow flex flex-col items-center w-full">
        <StorefrontTemplate
          templateId={theme.templateId}
          tenantName={tenant.name}
          products={products}
          vouchers={vouchers}
          content={theme.content}
          planId={planId}
          whatsappNumber={theme.whatsappNumber}
          primaryColor={theme.primaryColor}
          landingPage={theme.landingPage}
        />
      </main>
      {!isLandingPage && <StorefrontFooter tenantName={tenant.name} content={theme.content} templateId={theme.templateId} planId={planId} />}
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
