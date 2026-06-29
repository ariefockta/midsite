import { Sidebar } from "@/components/sidebar";
import { MobileNav } from "@/components/mobile-nav";
import { AdminTopbar } from "@/components/admin-topbar";

export default function DashboardLayout({ children }: { children: React.ReactNode }) {
  return (
    <>
      <Sidebar />
      <AdminTopbar />
      <MobileNav />
      <main className="min-w-0 overflow-x-hidden p-3 pt-20 sm:p-4 md:p-6 lg:ml-[260px] lg:px-10 lg:pb-10 lg:pt-24">
        {children}
      </main>
    </>
  );
}
