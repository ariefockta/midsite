"use server";

import { revalidatePath } from "next/cache";

const POSTGREST_URL = process.env.POSTGREST_URL ?? "http://localhost:5430";
const INSFORGE_SERVICE_KEY = process.env.INSFORGE_SERVICE_KEY ?? "";

function svcHeaders(): HeadersInit {
  return {
    "Content-Type": "application/json",
    ...(INSFORGE_SERVICE_KEY ? { Authorization: `Bearer ${INSFORGE_SERVICE_KEY}` } : {}),
  };
}

export async function saveContentAction(
  formData: FormData,
): Promise<{ ok: boolean; error?: string }> {
  const tenantId = String(formData.get("tenant_id") ?? "");
  if (!tenantId) return { ok: false, error: "Tenant ID required" };

  const contentJson = {
    hero: {
      headline: String(formData.get("hero_headline") ?? ""),
      subtitle: String(formData.get("hero_subtitle") ?? ""),
      buttonText: String(formData.get("hero_button_text") ?? ""),
      buttonLink: String(formData.get("hero_button_link") ?? "/shop"),
      imageUrl: String(formData.get("hero_image_url") ?? ""),
    },
    navbar: {
      logoText: String(formData.get("navbar_logo_text") ?? ""),
      showShop: formData.get("navbar_show_shop") === "on",
      showFaq: formData.get("navbar_show_faq") === "on",
      showTrack: formData.get("navbar_show_track") === "on",
    },
    featured: {
      enabled: formData.get("featured_enabled") === "on",
      title: String(formData.get("featured_title") ?? ""),
      subtitle: String(formData.get("featured_subtitle") ?? ""),
      limit: Math.max(1, Math.min(12, Number(formData.get("featured_limit") ?? 3) || 3)),
    },
    footer: {
      description: String(formData.get("footer_description") ?? ""),
      email: String(formData.get("footer_email") ?? ""),
      phone: String(formData.get("footer_phone") ?? ""),
      showBranding: formData.get("footer_show_branding") === "on",
    },
  };

  const logoUrl = String(formData.get("logo_url") ?? "");

  const existing = await fetch(
    `${POSTGREST_URL}/theme_settings?tenant_id=eq.${encodeURIComponent(tenantId)}&select=id,content_json&limit=1`,
    { headers: svcHeaders(), cache: "no-store" },
  );
  const rows = existing.ok ? await existing.json() : [];
  // Merge: preserve whatsappNumber, shippingOrigin, emailPrefs, manualPayment from existing
  const existingContent = rows[0]?.content_json ?? {};
  const mergedContentJson = {
    ...existingContent,
    ...contentJson,
  };

  const patchBody: Record<string, unknown> = {
    content_json: mergedContentJson,
    logo_url: logoUrl || null,
    updated_at: new Date().toISOString(),
  };

  const res = rows.length > 0
    ? await fetch(`${POSTGREST_URL}/theme_settings?tenant_id=eq.${encodeURIComponent(tenantId)}`, {
        method: "PATCH",
        headers: svcHeaders(),
        body: JSON.stringify(patchBody),
      })
    : await fetch(`${POSTGREST_URL}/theme_settings`, {
        method: "POST",
        headers: { ...svcHeaders(), Prefer: "return=minimal" },
        body: JSON.stringify({
          tenant_id: tenantId,
          template_id: "lentera",
          primary_color: "#00535b",
          secondary_color: "#8e4e14",
          content_json: contentJson,
          ...(logoUrl ? { logo_url: logoUrl } : {}),
          published_at: new Date().toISOString(),
        }),
      });

  if (!res.ok) {
    const text = await res.text();
    return { ok: false, error: `Gagal menyimpan: ${text}` };
  }

  revalidatePath("/editor/content");
  revalidatePath("/editor");
  return { ok: true };
}
