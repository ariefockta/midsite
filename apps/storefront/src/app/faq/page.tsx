// Customer support FAQ (ref: customer_support_faq_lentera_home)
import Link from "next/link";
import { getTenantFromHeaders } from "@/lib/tenant";
import { fetchTenantBySubdomain } from "@/lib/insforge";
import { StorefrontHeader } from "@/components/storefront-header";
import { StorefrontFooter } from "@/components/storefront-footer";

const FAQ_ITEMS = [
  { q: "Bagaimana cara melakukan pemesanan?", a: "Pilih produk, tambahkan ke keranjang, lalu lanjutkan ke checkout. Isi data pengiriman dan pilih metode pembayaran." },
  { q: "Metode pembayaran apa saja yang tersedia?", a: "Kami menerima transfer bank (VA), e-wallet (GoPay, OVO, DANA, ShopeePay), kartu kredit, QRIS, dan pembayaran di gerai retail." },
  { q: "Berapa lama estimasi pengiriman?", a: "Pengiriman reguler memakan waktu 3-5 hari kerja tergantung lokasi. Kami bekerja sama dengan JNE, J&T, dan SiCepat." },
  { q: "Bagaimana kebijakan pengembalian?", a: "Anda dapat mengajukan pengembalian dalam 30 hari setelah barang diterima. Barang harus dalam kondisi asli dan belum digunakan." },
  { q: "Apakah bisa melacak pesanan saya?", a: "Ya, setelah pesanan dikirim, Anda akan menerima email berisi nomor resi dan tautan pelacakan." },
  { q: "Bagaimana cara menghubungi customer service?", a: "Anda dapat menghubungi kami melalui email di support@midsite.id atau melalui fitur chat di halaman ini." },
];

export default async function FaqPage() {
  const { tenantId, subdomain } = await getTenantFromHeaders();
  if (!tenantId || !subdomain) return null;
  const tenant = await fetchTenantBySubdomain(subdomain);
  if (!tenant) return null;

  return (
    <>
      <StorefrontHeader tenantId={tenant.id} tenantName={tenant.name} />
      <main className="flex-grow bg-surface">
        <div className="max-w-container mx-auto px-margin-mobile md:px-margin-desktop py-8 md:py-12">
          <nav className="flex items-center gap-2 text-on-surface-variant font-label text-label-sm mb-6">
            <Link href="/" className="hover:text-primary transition-colors">Home</Link>
            <span className="material-symbols-outlined text-[16px]">chevron_right</span>
            <span className="text-on-surface font-medium">FAQ</span>
          </nav>

          <div className="max-w-3xl mx-auto">
            <div className="text-center mb-12">
              <h1 className="text-headline-md text-on-surface">Pertanyaan Umum</h1>
              <p className="text-body-lg text-on-surface-variant mt-2">
                Temukan jawaban untuk pertanyaan yang sering diajukan.
              </p>
              {/* Search */}
              <div className="relative mt-6 max-w-md mx-auto">
                <span className="material-symbols-outlined absolute left-4 top-1/2 -translate-y-1/2 text-on-surface-variant text-[20px]">search</span>
                <input
                  type="text"
                  placeholder="Cari pertanyaan..."
                  className="w-full pl-12 pr-4 py-3.5 rounded-full border border-outline-variant bg-surface-container-lowest text-body-md focus:outline-none focus:ring-2 focus:ring-primary transition-all"
                />
              </div>
            </div>

            {/* FAQ accordion */}
            <div className="space-y-3">
              {FAQ_ITEMS.map((item, i) => (
                <details
                  key={i}
                  className="group bg-surface-container-lowest rounded-2xl border border-outline-variant/20 shadow-card overflow-hidden"
                >
                  <summary className="flex items-center justify-between px-6 py-5 cursor-pointer list-none">
                    <span className="text-body-lg font-semibold text-on-surface pr-4">{item.q}</span>
                    <span className="material-symbols-outlined text-on-surface-variant group-open:rotate-180 transition-transform duration-200 flex-shrink-0">
                      expand_more
                    </span>
                  </summary>
                  <div className="px-6 pb-5 text-body-md text-on-surface-variant leading-relaxed border-t border-outline-variant/20 pt-4">
                    {item.a}
                  </div>
                </details>
              ))}
            </div>

            {/* Contact CTA */}
            <div className="mt-12 bg-primary-container/10 rounded-2xl border border-primary/20 p-8 text-center">
              <span className="material-symbols-outlined text-primary text-[40px]">support_agent</span>
              <h3 className="text-title-lg text-on-surface mt-4">Masih ada pertanyaan?</h3>
              <p className="text-body-md text-on-surface-variant mt-2">
                Tim kami siap membantu Anda.
              </p>
              <button className="mt-4 bg-primary text-on-primary text-body-md font-semibold px-6 py-3 rounded-full hover:bg-primary-container transition-all shadow-card">
                Hubungi Kami
              </button>
            </div>
          </div>
        </div>
      </main>
      <StorefrontFooter tenantName={tenant.name} />
    </>
  );
}
