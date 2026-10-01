// Storefront Editor — full-page experience (no admin sidebar)
import { adminListTenants } from "@/lib/insforge";
import { getTenantQuota, hasFeature } from "@/lib/quota";
import { saveThemeAction } from "./actions";
import { saveContentAction } from "./content/actions";
import StudioEditor from "./studio-editor";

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
      <div className="min-h-screen flex items-center justify-center bg-surface">
        <div className="text-center">
          <h1 className="text-headline-md text-on-surface">Storefront Editor</h1>
          <p className="mt-4 text-body-md text-on-surface-variant">Belum ada tenant.</p>
        </div>
      </div>
    );
  }

  const theme = await getThemeSettings(tenant.id);
  const quota = await getTenantQuota(tenant.id);
  const canMultiTemplate = hasFeature(quota.planId, "multiTemplate");
  const canWhiteLabel = hasFeature(quota.planId, "whiteLabel");

  const contentJson = theme?.content_json ?? {};
  const initialContent = {
    hero: {
      headline: contentJson.hero?.headline ?? "",
      subtitle: contentJson.hero?.subtitle ?? "",
      buttonText: contentJson.hero?.buttonText ?? "",
      buttonLink: contentJson.hero?.buttonLink ?? "/shop",
      imageUrl: contentJson.hero?.imageUrl ?? "",
    },
    navbar: {
      logoText: contentJson.navbar?.logoText ?? "",
      showShop: contentJson.navbar?.showShop ?? true,
      showFaq: contentJson.navbar?.showFaq ?? true,
      // ponytail: Starter has no checkout/tracking — force off regardless of DB
      showTrack: quota.planId === "starter" ? false : (contentJson.navbar?.showTrack ?? true),
    },
    featured: {
      enabled: contentJson.featured?.enabled ?? true,
      title: contentJson.featured?.title ?? "",
      subtitle: contentJson.featured?.subtitle ?? "",
      limit: contentJson.featured?.limit ?? 3,
    },
    footer: {
      description: contentJson.footer?.description ?? "",
      email: contentJson.footer?.email ?? "",
      phone: contentJson.footer?.phone ?? "",
      showBranding: contentJson.footer?.showBranding ?? true,
    },
  };

  return (
    <StudioEditor
      tenantId={tenant.id}
      tenantName={tenant.name}
      subdomain={tenant.subdomain}
      currentTemplate={theme?.template_id ?? "lentera"}
      currentPrimaryColor={theme?.primary_color ?? "#00535b"}
      currentSecondaryColor={theme?.secondary_color ?? "#8e4e14"}
      initialContent={initialContent}
      canMultiTemplate={canMultiTemplate}
      canWhiteLabel={canWhiteLabel}
      planId={quota.planId}
      saveThemeAction={saveThemeAction}
      saveContentAction={saveContentAction}
    />
  );
}
