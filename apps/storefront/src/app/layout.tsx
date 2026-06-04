import type { Metadata } from "next";
import { ChatWidget } from "@/components/chat-widget";
import "./globals.css";

export const metadata: Metadata = {
  title: {
    default: "Midsite — Platform E-commerce UMKM Indonesia | Bangun Toko Online dalam Menit",
    template: "%s | Midsite",
  },
  description: "Bangun toko online premium dalam hitungan menit. Platform e-commerce Indonesia dengan visual builder, logistik terintegrasi (JNE, J&T, SiCepat), pembayaran lengkap (Midtrans, QRIS, GoPay), dan analitik mendalam. Mulai gratis.",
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

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="id">
      <head>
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
        {children}
        <ChatWidget />
      </body>
    </html>
  );
}
