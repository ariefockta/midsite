"use client";

import { useSidebar } from "./sidebar-context";

export function MainContent({ children }: { children: React.ReactNode }) {
  const { collapsed } = useSidebar();

  return (
    <main
      className={`flex-1 mt-14 p-4 lg:p-8 pb-24 lg:pb-8 overflow-x-hidden transition-all duration-300 ${
        collapsed ? "lg:ml-[72px]" : "lg:ml-[240px]"
      }`}
    >
      {children}
    </main>
  );
}
