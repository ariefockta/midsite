// Storefront editor — wired to DB (theme_settings table)
import { adminListTenants } from "@/lib/insforge";
import { getTenantQuota, hasFeature } from "@/lib/quota";
import EditorForm from "./form";
import { saveThemeAction } from "./actions";

const POSTGREST_URL = process.env.POSTGREST_URL ?? "http://localhost:5430";
const INSFORGE_SERVICE_KEY = process.env.INSFORGE_SERVICE_KEY ?? "";

async function getThemeSettings(tenantId: string) {
  const res = await fetch(
    `${POSTGREST_URL}/theme_settings?tenant_id=eq.${tenantId}&select=*&limit=1`,
    {
      headers: {
        "Content-Type": "application/json",
        ...(INSFORGE_SERVICE_KEY ? { Authorization: `Bearer ${INSFORGE_SERVICE_KEY}` } : {}),
      },
      cache: "no-store",
    },
  );
  if (!res.ok) return null;
  const rows = await res.json();
  return rows[0] ?? null;
}

export default async function EditorPage() {
  const tenants = await adminListTenants();
  const tenant = tenants[0];

  if (!tenant) {
    return (
      <div>
        <h1 className="text-headline-md text-on-surface">Storefront Editor</h1>
        <p className="mt-4 text-body-md text-on-surface-variant">Belum ada tenant.</p>
      </div>
    );
  }

  const theme = await getThemeSettings(tenant.id);
  const quota = await getTenantQuota(tenant.id);
  const canMultiTemplate = hasFeature(quota.planId, "multiTemplate");

  return (
    <div className="flex flex-col gap-6">
      <div>
        <h1 className="text-headline-md text-on-surface">Storefront Editor</h1>
        <p className="text-body-md text-on-surface-variant mt-1">
          Kustomisasi tampilan toko <strong>{tenant.name}</strong>.
          {theme?.published_at && (
            <span className="ml-2 text-label-sm font-label text-tertiary">
              Terakhir publish: {new Date(theme.published_at).toLocaleString("id-ID")}
            </span>
          )}
        </p>
      </div>

      <EditorForm
        tenantId={tenant.id}
        subdomain={tenant.subdomain}
        currentTemplate={theme?.template_id ?? "lentera"}
        currentPrimaryColor={theme?.primary_color ?? "#00535b"}
        currentSecondaryColor={theme?.secondary_color ?? "#8e4e14"}
        action={saveThemeAction}
        canMultiTemplate={canMultiTemplate}
      />
    </div>
  );
}
