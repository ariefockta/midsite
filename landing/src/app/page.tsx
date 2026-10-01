"use client";

import { useEffect, useRef, useState } from "react";

// --- Data ---

const FEATURES_ID = [
  {
    icon: "view_quilt",
    title: "Visual Builder",
    desc: "Desain toko online tanpa coding. Pilih template, atur warna, dan publish dalam 5 menit.",
  },
  {
    icon: "local_shipping",
    title: "Logistik Terintegrasi",
    desc: "Cek ongkir otomatis dari JNE, J&T, dan SiCepat. Customer pilih kurir langsung di checkout.",
  },
  {
    icon: "analytics",
    title: "Analitik Penjualan",
    desc: "Lihat penjualan, produk terlaris, dan tren harian. Data real-time untuk keputusan bisnis cepat.",
  },
  {
    icon: "percent",
    title: "Voucher & Diskon",
    desc: "Buat kode voucher, atur minimum pembelian, dan batas penggunaan. Tingkatkan konversi dengan promo.",
  },
  {
    icon: "payments",
    title: "Pembayaran Lengkap",
    desc: "Terima semua metode: transfer bank, e-wallet, QRIS, kartu kredit. Otomatis konfirmasi.",
  },
  {
    icon: "smartphone",
    title: "Mobile-First",
    desc: "Toko Anda tampil sempurna di semua perangkat. Responsive dari desktop hingga smartphone.",
  },
];

const FEATURES_EN = [
  {
    icon: "view_quilt",
    title: "Visual Builder",
    desc: "Design your store without coding. Pick a template, set colors, and publish in 5 minutes.",
  },
  {
    icon: "local_shipping",
    title: "Integrated Logistics",
    desc: "Auto shipping rates from JNE, J&T, SiCepat. Customers choose courier at checkout.",
  },
  {
    icon: "analytics",
    title: "Sales Analytics",
    desc: "View sales, best-selling products, and daily trends. Real-time data for quick decisions.",
  },
  {
    icon: "percent",
    title: "Vouchers & Discounts",
    desc: "Create voucher codes, set minimum purchase, usage limits. Boost conversions with promos.",
  },
  {
    icon: "payments",
    title: "Complete Payments",
    desc: "Accept all methods: bank transfer, e-wallet, QRIS, credit card. Auto confirmation.",
  },
  {
    icon: "smartphone",
    title: "Mobile-First",
    desc: "Your store looks perfect on all devices. Responsive from desktop to smartphone.",
  },
];

const TESTIMONIALS = [
  {
    quote: "Dalam 2 minggu pakai Midsite, pesanan online kami naik 60%. Setup cepat dan dashboard-nya mudah dipahami tim.",
    quoteEn: "Within 2 weeks of using Midsite, our online orders increased 60%. Quick setup and the dashboard is easy for the team.",
    name: "Rina Kusuma",
    role: "Owner, BatikKultur",
    initials: "RK",
  },
  {
    quote: "Akhirnya ada platform yang paham UMKM. Ongkir otomatis, pembayaran lengkap, harga sangat terjangkau.",
    quoteEn: "Finally a platform that understands SMEs. Auto shipping, complete payments, very affordable pricing.",
    name: "Andi Pratama",
    role: "Founder, Kedai Kopi Lokal",
    initials: "AP",
  },
  {
    quote: "Migrasi dari marketplace ke toko sendiri jadi gampang. Sekarang kami punya brand identity yang lebih kuat.",
    quoteEn: "Migration from marketplace to our own store was easy. Now we have a stronger brand identity.",
    name: "Dian Sari",
    role: "CEO, SariAyu Digital",
    initials: "DS",
  },
];

const BRANDS = ["Fashion Lokal", "Kopi & Kuliner", "Aksesoris", "Produk Digital", "Skincare UMKM", "Kerajinan", "Sepatu Lokal", "Perlengkapan Rumah"];

const INTEGRATIONS = [
  { name: "JNE", icon: "package_2" },
  { name: "J&T Express", icon: "local_shipping" },
  { name: "SiCepat", icon: "rocket_launch" },
  { name: "QRIS", icon: "qr_code_2" },
  { name: "Virtual Account", icon: "account_balance" },
  { name: "E-Wallet", icon: "account_balance_wallet" },
  { name: "Kartu Kredit", icon: "credit_card" },
];

const FAQS_ID = [
  { q: "Apakah saya bisa menggunakan domain sendiri?", a: "Bisa. Paket Pro mendukung 1 custom domain dan paket Business hingga 5 domain. Tambahkan domain dari menu Pengaturan, lalu ikuti petunjuk DNS sampai statusnya aktif." },
  { q: "Berapa lama waktu yang dibutuhkan untuk membuat toko?", a: "Toko dasar dapat dibuat sekitar 5 menit setelah akun aktif. Waktu tambahan biasanya diperlukan untuk menyiapkan foto, deskripsi produk, pembayaran, dan pengiriman." },
  { q: "Apakah Midsite mengenakan biaya tambahan per transaksi?", a: "Midsite tidak mengambil komisi dari nilai penjualan. Biaya pemrosesan tetap dapat dikenakan oleh penyedia pembayaran atau pengiriman sesuai layanan yang dipilih." },
  { q: "Apakah produk dapat memiliki banyak ukuran dan warna?", a: "Bisa. Setiap produk dapat memiliki beberapa varian, masing-masing dengan SKU, harga, gambar, dan stok tersendiri. Batas paket dihitung dari jumlah produk utama." },
  { q: "Apakah Midsite cocok untuk bisnis yang baru mulai?", a: "Cocok. Paket Starter dapat digunakan untuk mencoba alur toko tanpa biaya. Saat katalog atau tim bertambah, Anda dapat upgrade tanpa membuat toko baru." },
  { q: "Bantuan teknis apa yang tersedia?", a: "Panduan mandiri tersedia di Help Center. Paket Pro mendapat chat support, sedangkan paket Business mendapat dukungan prioritas dan WhatsApp." },
];

const FAQS_EN = [
  { q: "Can I use my own domain?", a: "Yes. Pro supports one custom domain and Business supports up to five. Add it from Settings, then follow the DNS instructions until the domain becomes active." },
  { q: "How long does it take to create a store?", a: "A basic store can be created in about five minutes. Additional time is usually needed to prepare product photos, descriptions, payments, and shipping." },
  { q: "Does Midsite charge an additional transaction fee?", a: "Midsite does not take a commission from your sales. Payment or shipping providers may still charge their own service fees." },
  { q: "Can a product have multiple sizes and colors?", a: "Yes. Products can have multiple variants with their own SKU, price, image, and stock. Plan limits count the main product, not each variant." },
  { q: "Is Midsite suitable for a new business?", a: "Yes. Use Starter to test your store at no cost, then upgrade without rebuilding it when your catalog or team grows." },
  { q: "What technical support is available?", a: "Self-service guides are available in the Help Center. Pro includes chat support, while Business includes priority and WhatsApp support." },
];

// --- Animation Hook ---

function useInView(threshold = 0.15) {
  const ref = useRef<HTMLDivElement>(null);
  const [isVisible, setVisible] = useState(false);

  useEffect(() => {
    const observer = new IntersectionObserver(
      ([entry]) => { if (entry?.isIntersecting) setVisible(true); },
      { threshold },
    );
    if (ref.current) observer.observe(ref.current);
    return () => observer.disconnect();
  }, [threshold]);

  return { ref, isVisible };
}

function AnimatedSection({ children, className = "", delay = 0 }: { children: React.ReactNode; className?: string; delay?: number }) {
  const { ref, isVisible } = useInView();
  return (
    <div
      ref={ref}
      className={`transition-all duration-700 ease-out ${isVisible ? "opacity-100 translate-y-0" : "opacity-0 translate-y-8"} ${className}`}
      style={{ transitionDelay: `${delay}ms` }}
    >
      {children}
    </div>
  );
}

// --- Chat Widget ---

function ChatWidget() {
  const [open, setOpen] = useState(false);
  const [messages, setMessages] = useState<Array<{ from: "bot" | "user"; text: string }>>([
    { from: "bot", text: "Halo! 👋 Ada yang bisa kami bantu tentang Midsite?" },
  ]);
  const [input, setInput] = useState("");

  const send = () => {
    if (!input.trim()) return;
    setMessages((m) => [...m, { from: "user", text: input }]);
    setInput("");
    setTimeout(() => {
      setMessages((m) => [...m, { from: "bot", text: "Terima kasih! Tim kami akan segera merespons. Anda juga bisa email ke support@midsite.id" }]);
    }, 1000);
  };

  return (
    <>
      <button
        onClick={() => setOpen(!open)}
        className="fixed bottom-6 right-6 z-50 w-14 h-14 rounded-full bg-[#00535b] text-white shadow-xl shadow-[#006d77]/30 flex items-center justify-center hover:bg-[#006d77] transition-all hover:scale-105"
        aria-label="Chat Support"
      >
        <span className="material-symbols-outlined text-[24px]">{open ? "close" : "chat"}</span>
      </button>
      {open && (
        <div className="fixed bottom-24 right-6 z-50 w-[340px] max-h-[440px] bg-white rounded-2xl shadow-2xl border border-[#bec8ca]/30 flex flex-col overflow-hidden animate-slideUp">
          <div className="bg-[#00535b] px-5 py-4 text-white">
            <p className="font-semibold text-sm">Midsite Support</p>
            <p className="text-xs text-white/70">Biasanya merespons dalam 5 menit</p>
          </div>
          <div className="flex-1 overflow-y-auto p-4 space-y-3 max-h-[280px]">
            {messages.map((m, i) => (
              <div key={i} className={`flex ${m.from === "user" ? "justify-end" : "justify-start"}`}>
                <div className={`max-w-[80%] px-3.5 py-2.5 rounded-xl text-sm leading-relaxed ${m.from === "user" ? "bg-[#00535b] text-white" : "bg-[#f1f4f9] text-[#181c20]"}`}>
                  {m.text}
                </div>
              </div>
            ))}
          </div>
          <div className="border-t border-[#bec8ca]/30 p-3 flex gap-2">
            <input
              value={input}
              onChange={(e) => setInput(e.target.value)}
              onKeyDown={(e) => e.key === "Enter" && send()}
              placeholder="Ketik pesan..."
              className="flex-1 text-sm px-3 py-2 rounded-lg border border-[#bec8ca]/40 outline-none focus:border-[#00535b] transition-colors"
            />
            <button onClick={send} className="bg-[#00535b] text-white px-3 py-2 rounded-lg hover:bg-[#006d77] transition-colors">
              <span className="material-symbols-outlined text-[18px]">send</span>
            </button>
          </div>
        </div>
      )}
    </>
  );
}

// --- Main Component ---

export default function Page() {
  const [lang, setLang] = useState<"id" | "en">("id");
  const [mobileMenu, setMobileMenu] = useState(false);
  const t = lang === "id" ? ID_TEXTS : EN_TEXTS;
  const features = lang === "id" ? FEATURES_ID : FEATURES_EN;
  const faqs = lang === "id" ? FAQS_ID : FAQS_EN;

  return (
    <div className="min-h-screen bg-[#fafcff] text-[#181c20] overflow-x-hidden">
      {/* Sticky Header */}
      <header className="bg-white backdrop-blur-xl border-b border-[#bec8ca]/15 fixed top-0 left-0 right-0 z-50 transition-shadow">
        <div className="max-w-[1280px] mx-auto flex justify-between items-center px-4 md:px-10 h-14 md:h-16">
          <div className="flex items-center gap-2">
            <img src="/images/logo.png" alt="Midsite" className="h-5 md:h-7 w-auto rounded-sm" style={{ background: "transparent", mixBlendMode: "darken" }} />
          </div>
          <nav className="hidden lg:flex gap-7 items-center absolute left-1/2 -translate-x-1/2">
            <a href="#features" className="text-sm text-[#3e494a] hover:text-[#00535b] transition-colors font-medium">{t.navFeatures}</a>
            <a href="#pricing" className="text-sm text-[#3e494a] hover:text-[#00535b] transition-colors font-medium">{t.navPricing}</a>
            <a href="#testimonials" className="text-sm text-[#3e494a] hover:text-[#00535b] transition-colors font-medium">{t.navTestimonials}</a>
            <a href="#why" className="text-sm text-[#3e494a] hover:text-[#00535b] transition-colors font-medium">{t.navWhy}</a>
            <a href="#faq" className="text-sm text-[#3e494a] hover:text-[#00535b] transition-colors font-medium">FAQ</a>
          </nav>
          <div className="flex items-center gap-2 md:gap-3">
            <div className="hidden sm:flex items-center gap-0.5 text-xs mr-1">
              <button onClick={() => setLang("id")} className={`px-2 py-1 rounded-full transition-colors ${lang === "id" ? "bg-[#00535b] text-white" : "text-[#6f797a] hover:text-[#00535b]"}`}>ID</button>
              <button onClick={() => setLang("en")} className={`px-2 py-1 rounded-full transition-colors ${lang === "en" ? "bg-[#00535b] text-white" : "text-[#6f797a] hover:text-[#00535b]"}`}>EN</button>
            </div>
            <a href="http://localhost:3001/login" className="hidden md:block text-sm text-[#00535b] font-semibold hover:underline">
              Login
            </a>
            <a href="http://localhost:3001/login?mode=signup" className="bg-[#00535b] text-white text-xs md:text-sm font-semibold px-3 md:px-5 py-2 md:py-2.5 rounded-lg hover:bg-[#006d77] transition-colors shadow-sm whitespace-nowrap">
              {t.cta}
            </a>
            {/* Mobile hamburger */}
            <button onClick={() => setMobileMenu(!mobileMenu)} className="lg:hidden p-2 text-[#3e494a] hover:text-[#00535b] transition-colors -mr-2">
              <span className="material-symbols-outlined text-[24px]">{mobileMenu ? "close" : "menu"}</span>
            </button>
          </div>
        </div>
        {/* Mobile menu dropdown */}
        {mobileMenu && (
          <div className="lg:hidden border-t border-[#bec8ca]/15 bg-white px-4 py-4 space-y-1 animate-slideDown">
            <a href="#features" onClick={() => setMobileMenu(false)} className="block py-2.5 px-3 text-sm text-[#3e494a] hover:text-[#00535b] hover:bg-[#f0f7f8] rounded-lg transition-colors font-medium">{t.navFeatures}</a>
            <a href="#pricing" onClick={() => setMobileMenu(false)} className="block py-2.5 px-3 text-sm text-[#3e494a] hover:text-[#00535b] hover:bg-[#f0f7f8] rounded-lg transition-colors font-medium">{t.navPricing}</a>
            <a href="#testimonials" onClick={() => setMobileMenu(false)} className="block py-2.5 px-3 text-sm text-[#3e494a] hover:text-[#00535b] hover:bg-[#f0f7f8] rounded-lg transition-colors font-medium">{t.navTestimonials}</a>
            <a href="#why" onClick={() => setMobileMenu(false)} className="block py-2.5 px-3 text-sm text-[#3e494a] hover:text-[#00535b] hover:bg-[#f0f7f8] rounded-lg transition-colors font-medium">{t.navWhy}</a>
            <a href="#faq" onClick={() => setMobileMenu(false)} className="block py-2.5 px-3 text-sm text-[#3e494a] hover:text-[#00535b] hover:bg-[#f0f7f8] rounded-lg transition-colors font-medium">FAQ</a>
            <div className="flex items-center gap-2 pt-2 border-t border-[#bec8ca]/15 mt-2">
              <button onClick={() => { setLang("id"); setMobileMenu(false); }} className={`px-3 py-1.5 rounded-full text-xs font-medium ${lang === "id" ? "bg-[#00535b] text-white" : "text-[#6f797a]"}`}>ID</button>
              <button onClick={() => { setLang("en"); setMobileMenu(false); }} className={`px-3 py-1.5 rounded-full text-xs font-medium ${lang === "en" ? "bg-[#00535b] text-white" : "text-[#6f797a]"}`}>EN</button>
              <a href="http://localhost:3001/login" className="ml-auto text-sm text-[#00535b] font-semibold">Login</a>
            </div>
          </div>
        )}
      </header>

      {/* Spacer for fixed header */}
      <div className="h-16" />

      {/* Hero */}
      <section className="relative bg-gradient-to-b from-[#f0f7f8] via-[#fafcff] to-[#fafcff]">
        <div className="max-w-[1280px] mx-auto px-4 md:px-10 pt-16 pb-20 md:pt-24 md:pb-32 relative">
          <AnimatedSection className="max-w-3xl mx-auto text-center">
            <h1 className="text-3xl md:text-[3.25rem] font-extrabold text-[#181c20] leading-[1.15] tracking-tight">
              {t.heroTitle}
            </h1>
            <p className="mt-5 text-base md:text-lg text-[#3e494a] max-w-2xl mx-auto leading-relaxed">
              {t.heroSub}
            </p>
            <div className="mt-8 flex flex-col sm:flex-row gap-3 justify-center">
              <a href="http://localhost:3001/login?mode=signup" className="bg-[#00535b] text-white text-base font-semibold px-8 py-3.5 rounded-xl hover:bg-[#006d77] transition-all shadow-lg shadow-[#006d77]/20 hover:shadow-xl hover:-translate-y-0.5">
                {t.heroBtn1}
              </a>
              <a href="http://demo.localhost:3000" target="_blank" rel="noreferrer" className="border border-[#bec8ca] text-[#181c20] text-base font-medium px-8 py-3.5 rounded-xl hover:bg-white hover:border-[#00535b]/30 transition-all">
                {t.heroBtn2}
              </a>
            </div>
          </AnimatedSection>

          {/* Hero Screenshot */}
          <AnimatedSection className="mt-10 md:mt-20 max-w-5xl mx-auto relative" delay={200}>
            <div className="relative flex items-end justify-center">
              {/* Desktop - with hover float animation */}
              <div className="relative rounded-xl md:rounded-2xl border border-[#bec8ca]/30 bg-white shadow-2xl shadow-[#006d77]/8 overflow-hidden w-full md:max-w-[78%] animate-heroFloat">
                <div className="bg-[#f1f4f9] px-3 md:px-4 py-2 md:py-2.5 flex items-center gap-2 border-b border-[#bec8ca]/20">
                  <div className="flex gap-1.5">
                    <div className="w-2 h-2 md:w-2.5 md:h-2.5 rounded-full bg-[#ff5f57]" />
                    <div className="w-2 h-2 md:w-2.5 md:h-2.5 rounded-full bg-[#ffbd2e]" />
                    <div className="w-2 h-2 md:w-2.5 md:h-2.5 rounded-full bg-[#28ca42]" />
                  </div>
                  <div className="ml-2 md:ml-3 flex-1 bg-white rounded-md px-2 md:px-3 py-0.5 md:py-1 text-[8px] md:text-[10px] text-[#6f797a] border border-[#bec8ca]/30 font-mono">
                    admin.midsite.id/dashboard
                  </div>
                </div>
                <img src="/images/admin web.png" alt="Midsite Admin Dashboard" className="w-full h-auto block" />
              </div>
              {/* Mobile - hidden on very small screens, positioned better */}
              <div className="hidden sm:block absolute right-2 md:right-6 bottom-2 md:bottom-4 w-[22%] max-w-[150px] rounded-[16px] md:rounded-[22px] border-2 md:border-[3px] border-[#1a1a1a] bg-[#1a1a1a] shadow-2xl shadow-[#006d77]/15 overflow-hidden animate-heroFloatMobile">
                <div className="bg-[#1a1a1a] h-3 md:h-5 flex items-center justify-center">
                  <div className="w-10 md:w-14 h-2 md:h-3 rounded-full bg-[#2a2a2a]" />
                </div>
                <img src="/images/admin mobile.png" alt="Midsite Admin Mobile" className="w-full h-auto block" />
                <div className="bg-[#1a1a1a] h-2 md:h-4 flex items-center justify-center">
                  <div className="w-8 md:w-10 h-0.5 md:h-1 rounded-full bg-[#4a4a4a]" />
                </div>
              </div>
            </div>
          </AnimatedSection>
        </div>
      </section>

      {/* Brand Marquee */}
      <section className="py-8 border-y border-[#bec8ca]/15 bg-white overflow-hidden">
        <p className="text-center text-[10px] uppercase tracking-[0.2em] text-[#6f797a] mb-4 font-semibold">{t.trustedBy}</p>
        <div className="relative overflow-hidden">
          <div className="flex animate-marquee">
            {[...BRANDS, ...BRANDS, ...BRANDS, ...BRANDS].map((b, i) => (
              <span key={i} className="mx-10 md:mx-14 text-xl font-bold text-[#3e494a]/25 tracking-tight whitespace-nowrap flex-shrink-0">{b}</span>
            ))}
          </div>
        </div>
      </section>

      {/* Features */}
      <section id="features" className="py-20 md:py-28 bg-white">
        <div className="max-w-[1280px] mx-auto px-4 md:px-10">
          <AnimatedSection className="text-center mb-14">
            <h2 className="text-2xl md:text-[2.5rem] font-bold text-[#181c20] leading-tight">{t.featuresTitle}</h2>
            <p className="mt-4 text-base text-[#3e494a] max-w-xl mx-auto">{t.featuresSub}</p>
          </AnimatedSection>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
            {features.map((f, i) => (
              <AnimatedSection key={f.title} delay={i * 100}>
                <article className="group h-full p-6 rounded-2xl border border-[#bec8ca]/20 bg-gradient-to-b from-[#fafcff] to-white hover:shadow-xl hover:shadow-[#006d77]/5 hover:border-[#00535b]/20 transition-all duration-300">
                  <div className="w-11 h-11 rounded-xl bg-[#006d77]/8 flex items-center justify-center mb-4 group-hover:bg-[#006d77]/12 group-hover:scale-110 transition-all">
                    <span className="material-symbols-outlined text-[#00535b] text-[22px]">{f.icon}</span>
                  </div>
                  <h3 className="text-base font-bold text-[#181c20]">{f.title}</h3>
                  <p className="mt-2 text-sm text-[#3e494a] leading-relaxed">{f.desc}</p>
                </article>
              </AnimatedSection>
            ))}
          </div>
        </div>
      </section>

      {/* Why Not Marketplace */}
      <section id="why" className="py-20 md:py-28 bg-[#e8f4f5]">
        <div className="max-w-[1080px] mx-auto px-4 md:px-10">
          <AnimatedSection className="text-center mb-12">
            <h2 className="text-2xl md:text-[2.5rem] font-bold text-[#181c20] leading-tight">{t.whyTitle}</h2>
            <p className="mt-4 text-base text-[#3e494a] max-w-xl mx-auto">{t.whySub}</p>
          </AnimatedSection>
          <AnimatedSection delay={150}>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              {/* Own Store */}
              <div className="rounded-2xl border border-[#006d77]/20 bg-white p-7 shadow-sm hover:shadow-md transition-shadow">
                <div className="flex items-center gap-3 mb-5">
                  <span className="material-symbols-outlined text-[#00535b] text-[24px]">storefront</span>
                  <h3 className="text-lg font-bold text-[#181c20]">{t.whyOwnStore}</h3>
                </div>
                <ul className="space-y-3">
                  {(lang === "id" ? [
                    "Brand & domain sendiri",
                    "Data pelanggan 100% milik Anda",
                    "Tanpa perang harga dengan kompetitor",
                    "Margin keuntungan lebih besar",
                    "Bebas atur promo & voucher",
                  ] : [
                    "Your own brand & domain",
                    "100% customer data ownership",
                    "No price wars with competitors",
                    "Higher profit margins",
                    "Full control over promotions",
                  ]).map((item) => (
                    <li key={item} className="flex items-center gap-2.5 text-sm text-[#3e494a]">
                      <span className="material-symbols-outlined text-[#00854d] text-[16px]" style={{ fontVariationSettings: "'FILL' 1" }}>check_circle</span>
                      {item}
                    </li>
                  ))}
                </ul>
              </div>
              {/* Marketplace */}
              <div className="rounded-2xl border border-[#bec8ca]/30 bg-[#fafafa] p-7">
                <div className="flex items-center gap-3 mb-5">
                  <span className="material-symbols-outlined text-[#6f797a] text-[24px]">shopping_bag</span>
                  <h3 className="text-lg font-bold text-[#3e494a]">Marketplace</h3>
                </div>
                <ul className="space-y-3">
                  {(lang === "id" ? [
                    "Brand tenggelam di antara ribuan toko",
                    "Data pelanggan milik platform",
                    "Harus bersaing harga terus-menerus",
                    "Potongan komisi per transaksi",
                    "Tergantung kebijakan platform",
                  ] : [
                    "Brand lost among thousands of stores",
                    "Customer data belongs to platform",
                    "Constant price competition",
                    "Commission cut per transaction",
                    "Dependent on platform policies",
                  ]).map((item) => (
                    <li key={item} className="flex items-center gap-2.5 text-sm text-[#6f797a]">
                      <span className="material-symbols-outlined text-[#d32f2f] text-[16px]" style={{ fontVariationSettings: "'FILL' 1" }}>cancel</span>
                      {item}
                    </li>
                  ))}
                </ul>
              </div>
            </div>
          </AnimatedSection>
        </div>
      </section>

      {/* Pricing */}
      <section id="pricing" className="py-20 md:py-28 bg-white">
        <div className="max-w-[1080px] mx-auto px-4 md:px-10">
          <AnimatedSection className="text-center mb-14">
            <h2 className="text-2xl md:text-[2.5rem] font-bold text-[#181c20] leading-tight">{t.pricingTitle}</h2>
            <p className="mt-4 text-base text-[#3e494a] max-w-xl mx-auto">{t.pricingSub}</p>
          </AnimatedSection>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            <AnimatedSection delay={0}>
              <PricingCard
                name="Starter"
                price={t.priceFree}
                period={t.priceForever}
                features={lang === "id"
                  ? ["5 produk", "5 kategori", "1 admin", "Subdomain gratis", "Pesan via WhatsApp", "FAQ page", "Kelola pesanan manual", "1 template"]
                  : ["5 products", "5 categories", "1 admin", "Free subdomain", "Order via WhatsApp", "FAQ page", "Manual order management", "1 template"]
                }
                cta={t.ctaFree}
                href="http://localhost:3001/login?mode=signup&plan=starter"
              />
            </AnimatedSection>
            <AnimatedSection delay={150}>
              <PricingCard
                name="Pro"
                price="Rp 99.000"
                period={t.priceMonth}
                popular
                features={lang === "id"
                  ? ["100 produk", "Unlimited kategori", "5 staff", "1 custom domain", "Checkout & pembayaran online", "Lacak pesanan", "Voucher & diskon", "Analitik", "Multi template"]
                  : ["100 products", "Unlimited categories", "5 staff", "1 custom domain", "Online checkout & payments", "Order tracking", "Vouchers & discounts", "Analytics", "Multi template"]
                }
                cta={t.ctaPro}
                href="http://localhost:3001/login?mode=signup&plan=pro"
              />
            </AnimatedSection>
            <AnimatedSection delay={300}>
              <PricingCard
                name="Business"
                price="Rp 299.000"
                period={t.priceMonth}
                features={lang === "id"
                  ? ["Unlimited produk", "Unlimited staff", "5 custom domain", "Semua fitur Pro", "Analitik lanjutan", "API access", "White-label", "Priority support"]
                  : ["Unlimited products", "Unlimited staff", "5 custom domains", "All Pro features", "Advanced analytics", "API access", "White-label", "Priority support"]
                }
                cta={t.ctaBusiness}
                href="http://localhost:3001/login?mode=signup&plan=business"
              />
            </AnimatedSection>
          </div>
          <p className="mt-6 text-center text-xs md:text-sm text-[#6f797a]">
            {lang === "id"
              ? "Harga paket Midsite ditagihkan bulanan. Biaya payment gateway dan layanan pengiriman mengikuti ketentuan masing-masing penyedia."
              : "Midsite package prices are billed monthly. Payment gateway and shipping service fees follow each provider's terms."}
          </p>
        </div>
      </section>
      {/* Testimonials */}
      <section id="testimonials" className="py-20 md:py-28 bg-[#f7f9ff]">
        <div className="max-w-[1280px] mx-auto px-4 md:px-10">
          <AnimatedSection className="text-center mb-14">
            <h2 className="text-2xl md:text-[2.5rem] font-bold text-[#181c20] leading-tight">{t.testimonialsTitle}</h2>
          </AnimatedSection>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            {TESTIMONIALS.map((item, i) => (
              <AnimatedSection key={item.name} delay={i * 150}>
                <blockquote className="h-full p-6 rounded-2xl border border-[#bec8ca]/20 bg-white shadow-sm hover:shadow-md transition-shadow">
                  <div className="flex gap-0.5 mb-4">
                    {[1,2,3,4,5].map(s => (
                      <span key={s} className="material-symbols-outlined text-[#8e4e14] text-[18px]" style={{ fontVariationSettings: "'FILL' 1" }}>star</span>
                    ))}
                  </div>
                  <p className="text-sm text-[#3e494a] leading-relaxed">&ldquo;{lang === "id" ? item.quote : item.quoteEn}&rdquo;</p>
                  <div className="mt-5 flex items-center gap-3 pt-4 border-t border-[#bec8ca]/20">
                    <div className="w-10 h-10 rounded-full bg-gradient-to-br from-[#006d77]/20 to-[#006d77]/5 flex items-center justify-center text-xs font-bold text-[#00535b]">{item.initials}</div>
                    <div>
                      <p className="text-sm font-semibold text-[#181c20]">{item.name}</p>
                      <p className="text-xs text-[#6f797a]">{item.role}</p>
                    </div>
                  </div>
                </blockquote>
              </AnimatedSection>
            ))}
          </div>
        </div>
      </section>

      {/* Integrations */}
      <section id="integrations" className="py-20 md:py-28 bg-white">
        <div className="max-w-[1280px] mx-auto px-4 md:px-10 text-center">
          <AnimatedSection>
            <h2 className="text-2xl md:text-[2.5rem] font-bold text-[#181c20] leading-tight">{t.integrationsTitle}</h2>
            <p className="mt-4 text-base text-[#3e494a] max-w-xl mx-auto">{t.integrationsSub}</p>
          </AnimatedSection>
          <AnimatedSection delay={200}>
            <div className="mt-12 flex flex-wrap justify-center gap-4">
              {INTEGRATIONS.map((item) => (
                <div key={item.name} className="flex flex-col items-center gap-2.5 p-5 rounded-xl border border-[#bec8ca]/20 bg-[#fafcff] hover:bg-white hover:shadow-md hover:border-[#00535b]/20 transition-all w-[120px]">
                  <span className="material-symbols-outlined text-[#00535b] text-[28px]">{item.icon}</span>
                  <span className="text-xs font-semibold text-[#3e494a]">{item.name}</span>
                </div>
              ))}
            </div>
          </AnimatedSection>
        </div>
      </section>

      {/* FAQ */}
      <section id="faq" className="py-20 md:py-28 bg-[#f7f9ff]">
        <div className="max-w-3xl mx-auto px-4 md:px-10">
          <AnimatedSection className="text-center mb-12">
            <h2 className="text-2xl md:text-[2.5rem] font-bold text-[#181c20] leading-tight">{t.faqTitle}</h2>
          </AnimatedSection>
          <div className="space-y-3">
            {faqs.map((faq, i) => (
              <AnimatedSection key={faq.q} delay={i * 80}>
                <details className="group border border-[#bec8ca]/30 rounded-xl overflow-hidden bg-white">
                  <summary className="flex items-center justify-between px-6 py-4 cursor-pointer hover:bg-[#f1f4f9] transition-colors">
                    <span className="text-[15px] font-medium text-[#181c20] pr-4">{faq.q}</span>
                    <span className="material-symbols-outlined text-[#6f797a] group-open:rotate-180 transition-transform shrink-0">expand_more</span>
                  </summary>
                  <div className="px-6 pb-4 text-sm text-[#3e494a] leading-relaxed">{faq.a}</div>
                </details>
              </AnimatedSection>
            ))}
          </div>
        </div>
      </section>

      {/* CTA */}
      <section className="py-20 md:py-28 bg-gradient-to-br from-[#00535b] to-[#006d77] relative overflow-hidden">
        <div className="absolute inset-0 opacity-10">
          <div className="absolute top-10 left-10 w-64 h-64 rounded-full bg-white/20 blur-3xl" />
          <div className="absolute bottom-10 right-10 w-96 h-96 rounded-full bg-white/10 blur-3xl" />
        </div>
        <div className="max-w-3xl mx-auto px-4 md:px-10 text-center relative">
          <AnimatedSection>
            <h2 className="text-2xl md:text-4xl font-bold text-white leading-tight">{t.ctaTitle}</h2>
            <p className="mt-4 text-base md:text-lg text-white/80 max-w-xl mx-auto leading-relaxed">
              {t.ctaSub}
            </p>
            <div className="mt-10 flex flex-col sm:flex-row gap-4 justify-center">
              <a href="http://localhost:3001/login?mode=signup" className="bg-white text-[#00535b] text-base font-semibold px-8 py-4 rounded-xl hover:bg-[#f1f4f9] transition-all shadow-lg hover:-translate-y-0.5">
                {t.ctaBtn}
              </a>
            </div>
            <p className="mt-6 text-sm text-white/60">{t.ctaNote}</p>
          </AnimatedSection>
        </div>
      </section>

      {/* Footer */}
      <footer className="bg-white border-t border-[#bec8ca]/20 py-14">
        <div className="max-w-[1280px] mx-auto px-4 md:px-10">
          <div className="grid grid-cols-1 md:grid-cols-4 gap-10">
            <div>
              <img src="/images/logo.png" alt="Midsite" className="h-7 w-auto mb-3" style={{ mixBlendMode: "multiply" }} />
              <p className="text-sm text-[#6f797a] leading-relaxed">
                {t.footerDesc}
              </p>
            </div>
            <div>
              <h4 className="text-sm font-semibold text-[#181c20] mb-4">Menu</h4>
              <ul className="space-y-2.5 text-sm text-[#6f797a]">
                <li><a href="#features" className="hover:text-[#00535b] transition-colors">{t.navFeatures}</a></li>
                <li><a href="#pricing" className="hover:text-[#00535b] transition-colors">{t.navPricing}</a></li>
                <li><a href="#testimonials" className="hover:text-[#00535b] transition-colors">{t.navTestimonials}</a></li>
                <li><a href="#why" className="hover:text-[#00535b] transition-colors">{t.navWhy}</a></li>
                <li><a href="#faq" className="hover:text-[#00535b] transition-colors">FAQ</a></li>
              </ul>
            </div>
            <div>
              <h4 className="text-sm font-semibold text-[#181c20] mb-4">Support</h4>
              <ul className="space-y-2.5 text-sm text-[#6f797a]">
                <li><a href="/help" className="hover:text-[#00535b] transition-colors">Help Center</a></li>
                <li><a href="mailto:info@midsite.id" className="hover:text-[#00535b] transition-colors">info@midsite.id</a></li>
              </ul>
            </div>
            <div>
              <h4 className="text-sm font-semibold text-[#181c20] mb-4">Legal</h4>
              <ul className="space-y-2.5 text-sm text-[#6f797a]">
                <li><a href="/privacy" className="hover:text-[#00535b] transition-colors">Privacy Policy</a></li>
                <li><a href="/terms" className="hover:text-[#00535b] transition-colors">Terms of Service</a></li>
                <li><a href="/refund" className="hover:text-[#00535b] transition-colors">Refund Policy</a></li>
              </ul>
            </div>
          </div>
          <div className="mt-12 pt-6 border-t border-[#bec8ca]/20 text-center">
            <p className="text-xs text-[#6f797a]">&copy; 2026 Midsite. All rights reserved.</p>
          </div>
        </div>
      </footer>

      {/* Chat Widget */}
      <ChatWidget />

      {/* Animations */}
      <style>{`
        @keyframes float { 0%,100% { transform: translateY(0); } 50% { transform: translateY(-6px); } }
        .animate-float { animation: float 3s ease-in-out infinite; }
        @keyframes heroFloat { 0%,100% { transform: translateY(0); } 50% { transform: translateY(-8px); } }
        .animate-heroFloat { animation: heroFloat 4s ease-in-out infinite; }
        @keyframes heroFloatMobile { 0%,100% { transform: translateY(0); } 50% { transform: translateY(-12px); } }
        .animate-heroFloatMobile { animation: heroFloatMobile 4s ease-in-out infinite; animation-delay: 0.8s; }
        @keyframes marquee { 0% { transform: translateX(0); } 100% { transform: translateX(-50%); } }
        .animate-marquee { animation: marquee 40s linear infinite; }
        @keyframes slideUp { from { opacity: 0; transform: translateY(12px); } to { opacity: 1; transform: translateY(0); } }
        .animate-slideUp { animation: slideUp 0.3s ease-out; }
        @keyframes slideDown { from { opacity: 0; transform: translateY(-8px); } to { opacity: 1; transform: translateY(0); } }
        .animate-slideDown { animation: slideDown 0.2s ease-out; }
      `}</style>
    </div>
  );
}

// --- Pricing Card ---

function PricingCard({ name, price, period, features, cta, href, popular }: {
  name: string; price: string; period: string; features: string[]; cta: string; href: string; popular?: boolean;
}) {
  return (
    <div className={`rounded-2xl p-6 flex flex-col h-full transition-all hover:shadow-lg ${popular ? "border-2 border-[#00535b] bg-white shadow-lg shadow-[#006d77]/10 relative" : "border border-[#bec8ca]/30 bg-white"}`}>
      {popular && <span className="absolute -top-3 left-1/2 -translate-x-1/2 bg-[#00535b] text-white text-[11px] font-semibold px-3 py-1 rounded-full whitespace-nowrap">Paling Populer</span>}
      <h3 className="text-lg font-bold text-[#181c20]">{name}</h3>
      <p className={`mt-2 text-2xl font-bold ${popular ? "text-[#00535b]" : "text-[#181c20]"}`}>{price}<span className="text-sm font-normal text-[#6f797a]"> {period}</span></p>
      <ul className="mt-5 space-y-2.5 text-sm text-[#3e494a] flex-1">
        {features.map(f => (
          <li key={f} className="flex items-center gap-2"><span className="material-symbols-outlined text-[14px] text-[#00554c]">check_circle</span>{f}</li>
        ))}
      </ul>
      <a href={href} className={`mt-6 block text-center text-sm font-semibold py-3 rounded-xl transition-all ${popular ? "bg-[#00535b] text-white hover:bg-[#006d77]" : "border border-[#00535b] text-[#00535b] hover:bg-[#00535b]/5"}`}>{cta}</a>
    </div>
  );
}

// --- i18n ---

const ID_TEXTS = {
  cta: "Coba Gratis",
  navFeatures: "Fitur",
  navPricing: "Harga",
  navTestimonials: "Testimoni",
  navWhy: "Kenapa Midsite",
  navIntegrations: "Integrasi",
  heroBadge: "Platform #1 untuk UMKM Indonesia",
  heroTitle: "Buat Toko Online Gratis untuk UMKM Indonesia — Siap Jualan dalam 5 Menit",
  heroSub: "Platform e-commerce yang dirancang khusus untuk UMKM. Tanpa coding, harga terjangkau, fitur lengkap dari pembayaran hingga pengiriman.",
  heroBtn1: "Mulai Gratis Sekarang",
  heroBtn2: "Lihat Demo",
  statLabel1: "Rata-rata Peningkatan",
  statValue1: "Penjualan",
  statLabel2: "Merchant Aktif",
  trustedBy: "Dipercaya oleh UMKM Indonesia",
  featuresTitle: "Fitur Lengkap untuk Jualan Online",
  featuresSub: "Semua yang Anda butuhkan untuk memulai dan mengelola toko online, dalam satu platform simpel.",
  whyTitle: "Kenapa Toko Online Sendiri, Bukan Marketplace?",
  whySub: "Marketplace membatasi brand Anda. Dengan toko sendiri, Anda punya kendali penuh.",
  whyOwnStore: "Toko Online Sendiri",
  pricingTitle: "Harga Terjangkau untuk UMKM",
  pricingSub: "Mulai gratis selamanya. Upgrade kapan saja sesuai pertumbuhan bisnis Anda.",
  priceFree: "Gratis",
  priceForever: "selamanya",
  priceMonth: "/bulan",
  ctaFree: "Mulai Gratis",
  ctaBasic: "Pilih Pro",
  ctaPro: "Pilih Pro",
  ctaBusiness: "Pilih Business",
  testimonialsTitle: "Apa Kata Merchant Kami",
  integrationsTitle: "Terhubung dengan Ekosistem Terpercaya",
  integrationsSub: "Pengiriman dan pembayaran terintegrasi langsung — tanpa setup rumit.",
  faqTitle: "Pertanyaan yang Sering Diajukan",
  ctaTitle: "Siap Memulai Jualan Online?",
  ctaSub: "Bergabung dengan ribuan UMKM yang sudah tumbuh bersama Midsite. Buat toko pertama Anda sekarang.",
  ctaBtn: "Daftar Gratis Sekarang",
  ctaNote: "Setup gratis dalam 5 menit. Tanpa kartu kredit.",
  footerDesc: "Platform e-commerce Indonesia untuk UMKM yang ingin tumbuh dan bersaing di pasar digital.",
  footerProduct: "Produk",
};

const EN_TEXTS = {
  cta: "Try Free",
  navFeatures: "Features",
  navPricing: "Pricing",
  navTestimonials: "Testimonials",
  navWhy: "Why Midsite",
  navIntegrations: "Integrations",
  heroBadge: "#1 Platform for Indonesian SMEs",
  heroTitle: "Build Your Free Online Store for Indonesian SMEs — Ready to Sell in 5 Minutes",
  heroSub: "E-commerce platform designed for SMEs. No coding, affordable pricing, complete features from payments to shipping.",
  heroBtn1: "Start Free Now",
  heroBtn2: "View Demo",
  statLabel1: "Average Increase",
  statValue1: "Sales",
  statLabel2: "Active Merchants",
  trustedBy: "Trusted by Indonesian SMEs",
  featuresTitle: "Complete Features to Sell Online",
  featuresSub: "Everything you need to start and manage your online store, in one simple platform.",
  whyTitle: "Why Your Own Store, Not a Marketplace?",
  whySub: "Marketplaces limit your brand. With your own store, you have full control.",
  whyOwnStore: "Your Own Store",
  pricingTitle: "Affordable Pricing for SMEs",
  pricingSub: "Start free forever. Upgrade anytime as your business grows.",
  priceFree: "Free",
  priceForever: "forever",
  priceMonth: "/month",
  ctaFree: "Start Free",
  ctaBasic: "Choose Pro",
  ctaPro: "Choose Pro",
  ctaBusiness: "Choose Business",
  testimonialsTitle: "What Our Merchants Say",
  integrationsTitle: "Connected to a Trusted Ecosystem",
  integrationsSub: "Shipping and payments integrated directly — no complex setup needed.",
  faqTitle: "Frequently Asked Questions",
  ctaTitle: "Ready to Start Selling Online?",
  ctaSub: "Join thousands of SMEs growing with Midsite. Create your first store now.",
  ctaBtn: "Sign Up Free Now",
  ctaNote: "Free setup in 5 minutes. No credit card required.",
  footerDesc: "Indonesian e-commerce platform for SMEs looking to grow and compete in the digital market.",
  footerProduct: "Product",
};
