import type { Metadata } from "next";
import { ChatWidgetVisibility } from "@/components/chat-widget-visibility";
import { ThemeProvider } from "@/components/theme-provider";
import { getTenantFromHeaders } from "@/lib/tenant";
import { fetchTenantBySubdomain } from "@/lib/insforge";
import { getThemeForTenant } from "@/lib/theme";
import "./globals.css";

export const metadata: Metadata = {
  metadataBase: new URL(process.env.STOREFRONT_URL ?? "http://localhost:3000"),
  icons: { icon: "/favicon.png", apple: "/favicon.png" },
  title: {
    default: "Midsite — Platform E-commerce UMKM Indonesia | Bangun Toko Online dalam Menit",
    template: "%s | Midsite",
  },
  description: "Buat toko online gratis untuk UMKM Indonesia. Platform jualan online dengan ongkir otomatis JNE/J&T/SiCepat, pembayaran QRIS, GoPay, VA, dan template profesional. Siap jualan dalam 5 menit tanpa coding.",
  keywords: ["e-commerce Indonesia", "toko online UMKM", "website builder", "jualan online", "platform ecommerce", "Midsite", "buat toko online gratis"],
  openGraph: {
    type: "website",
    locale: "id_ID",
    siteName: "Midsite",
    title: "Midsite — Bangun Toko Online Premium dalam Hitungan Menit",
    description: "Platform e-commerce buatan Indonesia untuk UMKM. Visual builder, logistik terintegrasi, pembayaran lengkap. Mulai gratis.",
  },
  twitter: {
    card: "summary_large_image",
    title: "Midsite — Platform E-commerce UMKM Indonesia",
    description: "Bangun toko online premium dalam hitungan menit. Mulai gratis, tanpa coding.",
  },
  robots: {
    index: true,
    follow: true,
  },
};

export default async function RootLayout({ children }: { children: React.ReactNode }) {
  // Fetch theme for tenant to apply colors globally
  let primaryColor = "#00535b";
  let secondaryColor = "#8e4e14";

  try {
    const { tenantId, subdomain } = await getTenantFromHeaders();
    if (tenantId && subdomain) {
      const tenant = await fetchTenantBySubdomain(subdomain);
      if (tenant) {
        const theme = await getThemeForTenant(tenant.id);
        primaryColor = theme.primaryColor;
        secondaryColor = theme.secondaryColor;
      }
    }
  } catch { /* use defaults */ }

  return (
    <html lang="id">
      <head>
        <link rel="icon" href="/favicon.png" type="image/png" />
        <link rel="shortcut icon" href="/favicon.png" type="image/png" />
        <link rel="apple-touch-icon" href="/favicon.png" />
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="" />
        <link
          href="https://fonts.googleapis.com/css2?family=Plus+Jakarta+Sans:wght@400;500;600;700&family=Inter:wght@400;500&display=swap"
          rel="stylesheet"
        />
        <link
          href="https://fonts.googleapis.com/css2?family=Material+Symbols+Outlined:wght,FILL@100..700,0..1&display=swap"
          rel="stylesheet"
        />
      </head>
      <body className="min-h-screen flex flex-col">
        <ThemeProvider primaryColor={primaryColor} secondaryColor={secondaryColor}>
          {children}
        </ThemeProvider>
        <ChatWidgetVisibility />
      </body>
    </html>
  );
}
