import type { Metadata } from "next";
import { getSessionUser } from "@/lib/session";
import { getLocale } from "@/lib/locale";
import { AdminSidebar } from "@/components/admin-sidebar";
import { AdminTopbar } from "@/components/admin-topbar";
import { headers } from "next/headers";
import "./globals.css";

export const metadata: Metadata = {
  title: "Midsite Admin",
  description: "Dashboard merchant Midsite",
};

export default async function RootLayout({ children }: { children: React.ReactNode }) {
  const user = await getSessionUser();
  const locale = await getLocale();

  // Don't show sidebar on login/onboarding pages
  const headersList = await headers();
  const pathname = headersList.get("x-pathname") ?? "";
  const isAuthPage = pathname.startsWith("/login") || pathname.startsWith("/onboarding");
  const showChrome = user && !isAuthPage;

  return (
    <html lang={locale}>
      <head>
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="" />
        <link href="https://fonts.googleapis.com/css2?family=Plus+Jakarta+Sans:wght@400;500;600;700&family=Inter:wght@400;500&display=swap" rel="stylesheet" />
        <link href="https://fonts.googleapis.com/css2?family=Material+Symbols+Outlined:wght,FILL@100..700,0..1&display=swap" rel="stylesheet" />
      </head>
      <body className="min-h-screen bg-surface text-on-surface font-sans antialiased">
        {showChrome ? (
          <>
            <AdminSidebar />
            <AdminTopbar />
            <main className="flex-1 lg:ml-[280px] mt-16 p-margin-mobile lg:p-margin-desktop pb-24 lg:pb-margin-desktop overflow-x-hidden">
              {children}
            </main>
          </>
        ) : (
          children
        )}
      </body>
    </html>
  );
}
