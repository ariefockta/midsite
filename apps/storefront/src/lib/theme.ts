// Fetch theme_settings dari DB untuk tenant aktif
// Storefront akan apply warna dari sini ke CSS variables

import "server-only";

const POSTGREST_URL = process.env.POSTGREST_URL ?? "http://localhost:5430";

export interface ThemeSettings {
  templateId: string;
  primaryColor: string;
  secondaryColor: string;
  logoUrl: string | null;
}

const DEFAULT_THEME: ThemeSettings = {
  templateId: "lentera",
  primaryColor: "#00535b",
  secondaryColor: "#8e4e14",
  logoUrl: null,
};

export async function getThemeForTenant(tenantId: string): Promise<ThemeSettings> {
  try {
    const res = await fetch(
      `${POSTGREST_URL}/theme_settings?tenant_id=eq.${encodeURIComponent(tenantId)}&select=template_id,primary_color,secondary_color,logo_url&limit=1`,
      { next: { revalidate: 60, tags: [`theme:${tenantId}`] } },
    );
    if (!res.ok) return DEFAULT_THEME;
    const rows = await res.json();
    const row = rows[0];
    if (!row) return DEFAULT_THEME;
    return {
      templateId: row.template_id ?? "lentera",
      primaryColor: row.primary_color ?? "#00535b",
      secondaryColor: row.secondary_color ?? "#8e4e14",
      logoUrl: row.logo_url ?? null,
    };
  } catch {
    return DEFAULT_THEME;
  }
}
