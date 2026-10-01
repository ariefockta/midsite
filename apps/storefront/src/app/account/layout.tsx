import { redirect } from "next/navigation";
import { getTenantFromHeaders } from "@/lib/tenant";
import { fetchTenantBySubdomain } from "@/lib/insforge";
import { getCustomerSession } from "@/lib/customer-session";
import { getThemeForTenant } from "@/lib/theme";
import { StorefrontHeader } from "@/components/storefront-header";
import { StorefrontFooter } from "@/components/storefront-footer";
import { AccountNav } from "./account-nav";
import { getTenantPlanId } from "@/lib/tenant-plan";

export default async function AccountLayout({ children }: { children: React.ReactNode }) {
  const { tenantId, subdomain } = await getTenantFromHeaders();
  if (!tenantId || !subdomain) return null;
  const tenant = await fetchTenantBySubdomain(subdomain);
  if (!tenant) return null;
  const session = await getCustomerSession();
  if (!session) redirect("/auth");
  const theme = await getThemeForTenant(tenant.id);
  const planId = await getTenantPlanId(tenant.id);

  return (
    <>
      <StorefrontHeader tenantId={tenant.id} tenantName={tenant.name} content={theme.content} templateId={theme.templateId} planId={planId} logoUrl={theme.logoUrl} />
      <main className="flex-grow bg-surface">
        <div className="mx-auto max-w-container px-margin-mobile py-6 md:px-margin-desktop md:py-10">
          <div className="grid grid-cols-1 gap-5 lg:grid-cols-[280px_minmax(0,1fr)] lg:gap-8">
            <AccountNav name={session.name} email={session.email} />
            <div className="min-w-0">{children}</div>
          </div>
        </div>
      </main>
      <StorefrontFooter tenantName={tenant.name} content={theme.content} templateId={theme.templateId} planId={planId} />
    </>
  );
}
