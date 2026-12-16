// Fetch theme_settings dari DB untuk tenant aktif
// Storefront akan apply warna dari sini ke CSS variables

import "server-only";
import { query } from "@/lib/db";

export interface ContentSettings {
  hero: {
    headline: string;
    subtitle: string;
    buttonText: string;
    buttonLink: string;
    imageUrl: string;
  };
  navbar: {
    logoText: string;
    showShop: boolean;
    showFaq: boolean;
    showTrack: boolean;
  };
  featured: {
    enabled: boolean;
    title: string;
    subtitle: string;
    limit: number;
  };
  footer: {
    description: string;
    email: string;
    phone: string;
    showBranding: boolean;
  };
}

export interface ThemeSettings {
  templateId: string;
  primaryColor: string;
  secondaryColor: string;
  logoUrl: string | null;
  content: ContentSettings;
  whatsappNumber: string;
  landingPage: Record<string, unknown>;
}

const DEFAULT_CONTENT: ContentSettings = {
  hero: { headline: "", subtitle: "", buttonText: "", buttonLink: "/shop", imageUrl: "" },
  navbar: { logoText: "", showShop: true, showFaq: true, showTrack: true },
  featured: { enabled: true, title: "", subtitle: "", limit: 3 },
  footer: { description: "", email: "", phone: "", showBranding: true },
};

const DEFAULT_THEME: ThemeSettings = {
  templateId: "lentera",
  primaryColor: "#00535b",
  secondaryColor: "#8e4e14",
  logoUrl: null,
  content: DEFAULT_CONTENT,
  whatsappNumber: "",
  landingPage: {},
};

function parseContent(raw: unknown): ContentSettings {
  if (!raw || typeof raw !== "object") return DEFAULT_CONTENT;
  const c = raw as Record<string, unknown>;
  const hero = (c.hero ?? {}) as Record<string, unknown>;
  const navbar = (c.navbar ?? {}) as Record<string, unknown>;
  const featured = (c.featured ?? {}) as Record<string, unknown>;
  const footer = (c.footer ?? {}) as Record<string, unknown>;
  return {
    hero: {
      headline: String(hero.headline ?? ""),
      subtitle: String(hero.subtitle ?? ""),
      buttonText: String(hero.buttonText ?? ""),
      buttonLink: String(hero.buttonLink ?? "/shop"),
      imageUrl: String(hero.imageUrl ?? ""),
    },
    navbar: {
      logoText: String(navbar.logoText ?? ""),
      showShop: navbar.showShop !== false,
      showFaq: navbar.showFaq !== false,
      showTrack: navbar.showTrack !== false,
    },
    featured: {
      enabled: featured.enabled !== false,
      title: String(featured.title ?? ""),
      subtitle: String(featured.subtitle ?? ""),
      limit: Math.max(1, Math.min(12, Number(featured.limit ?? 3) || 3)),
    },
    footer: {
      description: String(footer.description ?? ""),
      email: String(footer.email ?? ""),
      phone: String(footer.phone ?? ""),
      showBranding: footer.showBranding !== false,
    },
  };
}

export async function getThemeForTenant(tenantId: string): Promise<ThemeSettings> {
  try {
    const result = await query<{
      template_id: string | null;
      primary_color: string | null;
      secondary_color: string | null;
      logo_url: string | null;
      content_json: Record<string, unknown> | null;
    }>(
      `SELECT template_id, primary_color, secondary_color, logo_url, content_json
       FROM theme_settings WHERE tenant_id = $1 LIMIT 1`,
      [tenantId],
    );
    const row = result.rows[0];
    if (!row) return DEFAULT_THEME;
    return {
      templateId: row.template_id ?? "lentera",
      primaryColor: row.primary_color ?? "#00535b",
      secondaryColor: row.secondary_color ?? "#8e4e14",
      logoUrl: row.logo_url ?? null,
      content: parseContent(row.content_json),
      whatsappNumber: String(row.content_json?.whatsappNumber ?? ""),
      landingPage: (row.content_json?.landingPage as Record<string, unknown>) ?? {},
    };
  } catch {
    return DEFAULT_THEME;
  }
}
