import { Sidebar } from "@/components/sidebar";
import { MobileNav } from "@/components/mobile-nav";

export default function DashboardLayout({ children }: { children: React.ReactNode }) {
  return (
    <>
      <Sidebar />
      <MobileNav />
      <main className="lg:ml-[260px] pt-16 lg:pt-0 p-6 md:p-8 lg:p-10">
        {children}
      </main>
    </>
  );
}
