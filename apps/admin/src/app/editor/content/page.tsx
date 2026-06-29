// Content Editor page — edit hero, navbar, and footer text for the storefront
import { adminListTenants } from "@/lib/insforge";
import ContentForm, { type ContentData } from "./form";
import { saveContentAction } from "./actions";
import Link from "next/link";

const POSTGREST_URL = process.env.POSTGREST_URL ?? "http://localhost:5430";
const INSFORGE_SERVICE_KEY = process.env.INSFORGE_SERVICE_KEY ?? "";

async function getContentSettings(tenantId: string): Promise<ContentData> {
  const defaultContent: ContentData = {
    hero: { headline: "", subtitle: "", buttonText: "", buttonLink: "/shop", imageUrl: "" },
    navbar: { logoText: "", showShop: true, showFaq: true, showTrack: true },
    featured: { enabled: true, title: "", subtitle: "", limit: 3 },
    footer: { description: "", email: "", phone: "", showBranding: true },
  };

  try {
    const res = await fetch(
      `${POSTGREST_URL}/theme_settings?tenant_id=eq.${encodeURIComponent(tenantId)}&select=content_json&limit=1`,
      {
        headers: {
          "Content-Type": "application/json",
          ...(INSFORGE_SERVICE_KEY ? { Authorization: `Bearer ${INSFORGE_SERVICE_KEY}` } : {}),
        },
        cache: "no-store",
      },
    );
    if (!res.ok) return defaultContent;
    const rows = await res.json();
    const row = rows[0];
    if (!row?.content_json) return defaultContent;

    const c = row.content_json;
    return {
      hero: {
        headline: c.hero?.headline ?? "",
        subtitle: c.hero?.subtitle ?? "",
        buttonText: c.hero?.buttonText ?? "",
        buttonLink: c.hero?.buttonLink ?? "/shop",
        imageUrl: c.hero?.imageUrl ?? "",
      },
      navbar: {
        logoText: c.navbar?.logoText ?? "",
        showShop: c.navbar?.showShop ?? true,
        showFaq: c.navbar?.showFaq ?? true,
        showTrack: c.navbar?.showTrack ?? true,
      },
      featured: {
        enabled: c.featured?.enabled ?? true,
        title: c.featured?.title ?? "",
        subtitle: c.featured?.subtitle ?? "",
        limit: c.featured?.limit ?? 3,
      },
      footer: {
        description: c.footer?.description ?? "",
        email: c.footer?.email ?? "",
        phone: c.footer?.phone ?? "",
        showBranding: c.footer?.showBranding ?? true,
      },
    };
  } catch {
    return defaultContent;
  }
}

export default async function ContentEditorPage() {
  const tenants = await adminListTenants();
  const tenant = tenants[0];

  if (!tenant) {
    return (
      <div>
        <h1 className="text-headline-md text-on-surface">Konten Storefront</h1>
        <p className="mt-4 text-body-md text-on-surface-variant">Belum ada tenant.</p>
      </div>
    );
  }

  const content = await getContentSettings(tenant.id);

  return (
    <div className="flex flex-col gap-6">
      <div>
        <h1 className="text-headline-md text-on-surface">Konten Storefront</h1>
        <p className="text-body-md text-on-surface-variant mt-1">
          Edit teks dan konten untuk toko <strong>{tenant.name}</strong>.
        </p>
      </div>

      {/* Tab navigation */}
      <div className="flex gap-1 bg-surface-container rounded-xl p-1 w-fit">
        <Link
          href="/editor"
          className="px-4 py-2 rounded-lg text-body-md text-on-surface-variant hover:bg-surface-container-high transition-colors"
        >
          Template & Warna
        </Link>
        <div className="px-4 py-2 rounded-lg text-body-md font-semibold text-primary bg-surface-container-lowest shadow-sm">
          Konten
        </div>
      </div>

      <ContentForm
        tenantId={tenant.id}
        tenantName={tenant.name}
        initialContent={content}
        action={saveContentAction}
      />
    </div>
  );
}
