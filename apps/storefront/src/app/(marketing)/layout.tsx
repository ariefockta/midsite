import Link from "next/link";

export default function MarketingLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <div className="min-h-screen bg-white">
      <nav className="border-b border-[#bec8ca]/20">
        <div className="max-w-[800px] mx-auto px-6 py-4">
          <Link
            href="/"
            className="inline-flex items-center gap-1.5 text-sm text-[#00535b] font-medium hover:underline"
          >
            <span className="material-symbols-outlined text-[18px]">
              arrow_back
            </span>
            Kembali ke Beranda
          </Link>
        </div>
      </nav>
      <main className="max-w-[800px] mx-auto px-6 py-12 md:py-16">
        {children}
      </main>
    </div>
  );
}
