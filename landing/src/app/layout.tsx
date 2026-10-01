import type { Metadata } from "next";
import "./globals.css";

const SITE_URL = "https://midsite.id";

export const metadata: Metadata = {
  metadataBase: new URL(SITE_URL),
  icons: {
    icon: "/favicon.png",
    apple: "/favicon.png",
  },
  title: {
    default: "Midsite — Buat Toko Online Gratis untuk UMKM Indonesia",
    template: "%s — Midsite",
  },
  description: "Platform e-commerce Indonesia untuk UMKM. Buat toko online gratis dalam 5 menit tanpa coding. Pembayaran lengkap, logistik terintegrasi, harga terjangkau mulai Rp 0.",
  keywords: [
    "buat toko online gratis",
    "e-commerce UMKM Indonesia",
    "toko online UMKM",
    "website builder Indonesia",
    "jualan online gratis",
    "platform e-commerce murah",
    "Midsite",
    "toko online tanpa coding",
    "QRIS",
    "JNE",
    "J&T",
  ],
  authors: [{ name: "Midsite", url: SITE_URL }],
  creator: "Midsite",
  publisher: "PT Midsite Teknologi Indonesia",
  robots: {
    index: true,
    follow: true,
    googleBot: { index: true, follow: true, "max-video-preview": -1, "max-image-preview": "large", "max-snippet": -1 },
  },
  alternates: {
    canonical: SITE_URL,
    languages: { "id-ID": SITE_URL, "en-US": `${SITE_URL}/en` },
  },
  openGraph: {
    type: "website",
    locale: "id_ID",
    alternateLocale: "en_US",
    url: SITE_URL,
    siteName: "Midsite",
    title: "Midsite — Buat Toko Online Gratis untuk UMKM Indonesia",
    description: "Platform e-commerce Indonesia untuk UMKM. Buat toko online dalam 5 menit tanpa coding. Mulai gratis, harga terjangkau.",
    images: [{ url: "/images/og-image.png", width: 1200, height: 630, alt: "Midsite — Platform E-commerce UMKM Indonesia" }],
  },
  twitter: {
    card: "summary_large_image",
    title: "Midsite — Buat Toko Online Gratis untuk UMKM Indonesia",
    description: "Platform e-commerce untuk UMKM. Gratis, tanpa coding, fitur lengkap.",
    images: ["/images/og-image.png"],
  },
  other: {
    "geo.region": "ID",
    "geo.placename": "Indonesia",
    "geo.position": "-6.2088;106.8456",
    ICBM: "-6.2088, 106.8456",
  },
  category: "technology",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="id">
      <head>
        <link rel="icon" href="/favicon.png" type="image/png" />
        <link rel="shortcut icon" href="/favicon.png" type="image/png" />
        <link rel="apple-touch-icon" href="/favicon.png" />
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="" />
        <link href="https://fonts.googleapis.com/css2?family=Plus+Jakarta+Sans:wght@400;500;600;700;800&display=swap" rel="stylesheet" />
        <link href="https://fonts.googleapis.com/css2?family=Material+Symbols+Outlined:opsz,wght,FILL,GRAD@20..48,100..700,0..1,-50..200&display=swap" rel="stylesheet" />
        {/* JSON-LD Structured Data */}
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{
            __html: JSON.stringify({
              "@context": "https://schema.org",
              "@type": "SoftwareApplication",
              name: "Midsite",
              applicationCategory: "BusinessApplication",
              operatingSystem: "Web",
              offers: [
                { "@type": "Offer", price: "0", priceCurrency: "IDR", name: "Starter" },
                { "@type": "Offer", price: "99000", priceCurrency: "IDR", name: "Pro" },
                { "@type": "Offer", price: "299000", priceCurrency: "IDR", name: "Business" },
              ],
              aggregateRating: { "@type": "AggregateRating", ratingValue: "4.8", reviewCount: "127" },
              description: "Platform e-commerce Indonesia untuk UMKM. Buat toko online gratis dalam 5 menit.",
              url: "https://midsite.id",
              publisher: {
                "@type": "Organization",
                name: "PT Midsite Teknologi Indonesia",
                url: "https://midsite.id",
                address: { "@type": "PostalAddress", addressCountry: "ID", addressRegion: "DKI Jakarta" },
              },
            }),
          }}
        />
      </head>
      <body suppressHydrationWarning>{children}</body>
    </html>
  );
}
