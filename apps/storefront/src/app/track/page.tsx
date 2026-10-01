// Order tracking tanpa login — customer input email + order ID
import Link from "next/link";
import { getTenantFromHeaders } from "@/lib/tenant";
import { fetchTenantBySubdomain } from "@/lib/insforge";
import { StorefrontHeader } from "@/components/storefront-header";
import TrackForm from "./form";
import { getThemeForTenant } from "@/lib/theme";
import { getTenantPlanId } from "@/lib/tenant-plan";
import { redirect } from "next/navigation";

export default async function TrackPage() {
  const { tenantId, subdomain } = await getTenantFromHeaders();
  if (!tenantId || !subdomain) return null;
  const tenant = await fetchTenantBySubdomain(subdomain);
  if (!tenant) return null;

  // ponytail: Starter plan has no online payment → no tracking
  const planId = await getTenantPlanId(tenant.id);
  if (planId === "starter") redirect("/");

  const theme = await getThemeForTenant(tenant.id);

  return (
    <>
      <StorefrontHeader tenantId={tenant.id} tenantName={tenant.name} content={theme.content} templateId={theme.templateId} />
      <main className="flex-grow bg-surface">
        <div className="max-w-container mx-auto px-margin-mobile md:px-margin-desktop py-12 md:py-20">
          <div className="max-w-md mx-auto text-center">
            <span className="material-symbols-outlined text-[48px] text-primary">package_2</span>
            <h1 className="text-headline-md text-on-surface mt-4">Lacak Pesanan</h1>
            <p className="text-body-md text-on-surface-variant mt-2">
              Masukkan email atau nomor HP yang digunakan saat checkout untuk melihat pesanan Anda.
            </p>
            <TrackForm tenantId={tenant.id} />
          </div>
        </div>
      </main>
    </>
  );
}
