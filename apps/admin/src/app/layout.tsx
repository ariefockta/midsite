import type { Metadata } from "next";
import { getSessionUser } from "@/lib/session";
import { getLocale } from "@/lib/locale";
import { LocaleProvider } from "@/components/locale-provider";
import { AdminShell } from "@/components/admin-shell";
import { headers } from "next/headers";
import { adminListTenants } from "@/lib/insforge";
import { getTenantQuota, hasFeature } from "@/lib/quota";
import { getCurrentTenantContext } from "@/lib/rbac";
import "./globals.css";

export const metadata: Metadata = {
  title: "Midsite Admin",
  description: "Dashboard merchant Midsite",
  icons: { icon: "/favicon.png", apple: "/favicon.png" },
};

export default async function RootLayout({ children }: { children: React.ReactNode }) {
  const user = await getSessionUser();
  const locale = await getLocale();

  // Used only to avoid unnecessary tenant work on public standalone pages.
  const headersList = await headers();
  const pathname = headersList.get("x-pathname") ?? "";
  const isPublicStandalonePage = pathname.startsWith("/login") || pathname.startsWith("/onboarding") || pathname.startsWith("/billing/success") || pathname.startsWith("/verify");
  const tenantCtx = user && !isPublicStandalonePage ? await getCurrentTenantContext() : null;

  // Determine hidden sidebar paths based on plan
  let hiddenPaths: string[] = [];
  if (user && !isPublicStandalonePage) {
    try {
      const role = tenantCtx?.role ?? null;
      if (role === "staff") {
        hiddenPaths.push("/staff", "/billing", "/payments", "/settings", "/editor", "/analytics");
      } else if (role === "admin") {
        hiddenPaths.push("/billing", "/staff");
      }

      // Plan-based restrictions (apply to all roles including owner)
      const tenants = await adminListTenants();
      const tenant = tenants[0];
      if (tenant) {
        const quota = await getTenantQuota(tenant.id);
        if (quota.planId === "starter" || quota.planId === "free") {
          hiddenPaths.push("/staff", "/vouchers", "/chat", "/analytics", "/balance", "/payments");
        }
        if (!hasFeature(quota.planId, "voucher")) {
          hiddenPaths.push("/vouchers");
        }
        if (!hasFeature(quota.planId, "analytics")) {
          hiddenPaths.push("/analytics");
        }
        if (!hasFeature(quota.planId, "chatSupport")) {
          hiddenPaths.push("/chat");
        }

        // Tenant mode restrictions
        const themeRes = await fetch(
          `${process.env.POSTGREST_URL ?? "http://localhost:5430"}/theme_settings?tenant_id=eq.${tenant.id}&select=content_json&limit=1`,
          { headers: { ...(process.env.INSFORGE_SERVICE_KEY ? { Authorization: `Bearer ${process.env.INSFORGE_SERVICE_KEY}` } : {}) }, cache: "no-store" },
        );
        if (themeRes.ok) {
          const themeRows = await themeRes.json();
          const tenantMode = themeRows[0]?.content_json?.tenantMode;
          if (tenantMode === "landingpage") {
            hiddenPaths.push("/products/categories", "/editor");
          } else {
            hiddenPaths.push("/landing-editor");
          }
        }
      }
    } catch { /* ignore */ }
  }

  return (
    <html lang={locale}>
      <head>
        <link rel="icon" href="/favicon.png" type="image/png" />
        <link rel="shortcut icon" href="/favicon.png" type="image/png" />
        <link rel="apple-touch-icon" href="/favicon.png" />
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="" />
        <link href="https://fonts.googleapis.com/css2?family=Plus+Jakarta+Sans:wght@400;500;600;700&family=Inter:wght@400;500&display=swap" rel="stylesheet" />
        <link href="https://fonts.googleapis.com/css2?family=Material+Symbols+Outlined:wght,FILL@100..700,0..1&display=swap" rel="stylesheet" />
      </head>
      <body className="min-h-screen bg-surface text-on-surface font-sans antialiased">
        <LocaleProvider locale={locale}>
          <AdminShell
            userPresent={Boolean(user)}
            hiddenPaths={hiddenPaths}
            profileName={tenantCtx?.displayName ?? null}
            profileRole={tenantCtx?.role ?? null}
            profileEmail={tenantCtx?.email ?? null}
          >
            {children}
          </AdminShell>
        </LocaleProvider>
      </body>
    </html>
  );
}
