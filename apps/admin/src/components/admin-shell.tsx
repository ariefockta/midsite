"use client";

import type { ReactNode } from "react";
import { usePathname } from "next/navigation";
import { AdminSidebar } from "./admin-sidebar";
import { AdminTopbar } from "./admin-topbar";
import { MainContent } from "./main-content";
import { SidebarProvider } from "./sidebar-context";

type TenantRole = "owner" | "admin" | "staff";

interface Props {
  children: ReactNode;
  userPresent: boolean;
  hiddenPaths: string[];
  profileName: string | null;
  profileRole: TenantRole | null;
  profileEmail: string | null;
}

export function AdminShell({
  children,
  userPresent,
  hiddenPaths,
  profileName,
  profileRole,
  profileEmail,
}: Props) {
  const pathname = usePathname();
  const isStandalonePage =
    pathname.startsWith("/login") ||
    pathname.startsWith("/onboarding") ||
    pathname.startsWith("/billing/success") ||
    pathname.startsWith("/verify");

  if (!userPresent || isStandalonePage) {
    return <>{children}</>;
  }

  return (
    <SidebarProvider>
      <AdminSidebar hiddenPaths={hiddenPaths} />
      <AdminTopbar
        hiddenPaths={hiddenPaths}
        profileName={profileName}
        profileRole={profileRole}
        profileEmail={profileEmail}
      />
      <MainContent>{children}</MainContent>
    </SidebarProvider>
  );
}
