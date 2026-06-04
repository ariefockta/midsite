"use client";

import { useEffect, useRef, useState } from "react";

// --- Data ---

const FEATURES = [
  {
    icon: "view_quilt",
    title: "Visual Builder",
    desc: "Desain toko online tanpa coding. Pilih template, atur warna, dan publish dalam 5 menit.",
    illustration: "dashboard",
  },
  {
    icon: "local_shipping",
    title: "Logistik Terintegrasi",
    desc: "Cek ongkir otomatis dari JNE, J&T, dan SiCepat. Customer pilih kurir langsung di checkout.",
    illustration: "local_shipping",
  },
  {
    icon: "analytics",
    title: "Analitik Real-time",
    desc: "Lihat penjualan, produk terlaris, dan perilaku pembeli. Data harian untuk keputusan cepat.",
    illustration: "monitoring",
  },
];

const TESTIMONIALS = [
  {
    quote: "Dalam 2 minggu pakai Midsite, pesanan online kami naik 60%. Setup cepat dan dashboard-nya mudah dipahami tim.",
    name: "Rina Kusuma",
    role: "Owner, BatikKultur",
    initials: "RK",
  },
  {
    quote: "Akhirnya ada platform yang paham UMKM. Ongkir otomatis, pembayaran lengkap, harga sangat terjangkau.",
    name: "Andi Wijaya",
    role: "Founder, KopiKenangan",
    initials: "AW",
  },
  {
    quote: "Migrasi dari marketplace ke toko sendiri jadi gampang. Sekarang kami punya brand identity yang lebih kuat.",
    name: "Dian Sari",
    role: "CEO, SariAyu Digital",
    initials: "DS",
  },
];

const BRANDS = ["BatikKultur", "KopiKenangan", "Erigo", "KRAV", "SariAyu"];

const INTEGRATIONS = [
  { name: "JNE", icon: "package_2" },
  { name: "J&T Express", icon: "local_shipping" },
  { name: "SiCepat", icon: "rocket_launch" },
  { name: "Midtrans", icon: "credit_card" },
  { name: "QRIS", icon: "qr_code_2" },
  { name: "GoPay", icon: "account_balance_wallet" },
  { name: "BCA VA", icon: "account_balance" },
];

const FAQS = [
  { q: "Apakah saya bisa menggunakan domain sendiri?", a: "Ya, semua paket berbayar sudah termasuk custom domain. Anda tinggal pointing DNS ke server kami." },
  { q: "Berapa lama setup toko?", a: "Kurang dari 5 menit. Pilih template, isi nama toko, upload produk â€” langsung bisa terima pesanan." },
  { q: "Apakah ada biaya transaksi tambahan?", a: "Midsite tidak memungut biaya per transaksi. Anda hanya bayar fee payment gateway (Midtrans ~2.9% per transaksi)." },
  { q: "Produk saya cuma sedikit tapi banyak varian, bisa?", a: "Bisa! Setiap produk bisa punya unlimited varian (ukuran, warna, dll). Limit paket hanya untuk jumlah produk induk." },
  { q: "Bisa migrasi dari Shopify atau marketplace?", a: "Ya, kami sediakan panduan migrasi dan bisa bantu import produk dari platform lain via CSV." },
  { q: "Apakah ada bantuan teknis?", a: "Semua paket dapat chat support. Paket Pro ke atas mendapat priority response dan WhatsApp dedicated." },
];

// --- Animation Hook ---

function useInView() {
  const ref = useRef<HTMLDivElement>(null);
  const [isVisible, setVisible] = useState(false);

  useEffect(() => {
    const observer = new IntersectionObserver(
      ([entry]) => { if (entry.isIntersecting) setVisible(true); },
      { threshold: 0.15 },
    );
    if (ref.current) observer.observe(ref.current);
    return () => observer.disconnect();
  }, []);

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

// --- SVG Illustrations ---

function HeroIllustration() {
  return (
    <svg viewBox="0 0 800 450" className="w-full h-full" fill="none" xmlns="http://www.w3.org/2000/svg">
      {/* Browser frame */}
      <rect x="40" y="20" width="720" height="410" rx="12" fill="#ffffff" stroke="#bec8ca" strokeWidth="1.5"/>
      <rect x="40" y="20" width="720" height="36" rx="12" fill="#f1f4f9"/>
      <circle cx="64" cy="38" r="5" fill="#ff5f57"/><circle cx="82" cy="38" r="5" fill="#ffbd2e"/><circle cx="100" cy="38" r="5" fill="#28ca42"/>
      {/* Sidebar */}
      <rect x="40" y="56" width="180" height="374" fill="#f7f9ff"/>
      <rect x="56" y="72" width="100" height="14" rx="3" fill="#00535b" opacity="0.7"/>
      <rect x="56" y="100" width="148" height="10" rx="3" fill="#bec8ca" opacity="0.5"/>
      <rect x="56" y="120" width="148" height="10" rx="3" fill="#bec8ca" opacity="0.5"/>
      <rect x="56" y="140" width="148" height="10" rx="3" fill="#00535b" opacity="0.2"/>
      <rect x="56" y="160" width="148" height="10" rx="3" fill="#bec8ca" opacity="0.5"/>
      <rect x="56" y="180" width="148" height="10" rx="3" fill="#bec8ca" opacity="0.5"/>
      {/* Main content - cards */}
      <rect x="240" y="72" width="160" height="80" rx="8" fill="#006d77" opacity="0.1"/>
      <rect x="256" y="88" width="80" height="8" rx="2" fill="#00535b" opacity="0.6"/>
      <rect x="256" y="104" width="60" height="20" rx="3" fill="#00535b" opacity="0.8"/>
      <rect x="420" y="72" width="160" height="80" rx="8" fill="#8e4e14" opacity="0.1"/>
      <rect x="436" y="88" width="80" height="8" rx="2" fill="#8e4e14" opacity="0.6"/>
      <rect x="436" y="104" width="60" height="20" rx="3" fill="#8e4e14" opacity="0.8"/>
      <rect x="600" y="72" width="140" height="80" rx="8" fill="#00554c" opacity="0.1"/>
      <rect x="616" y="88" width="80" height="8" rx="2" fill="#00554c" opacity="0.6"/>
      <rect x="616" y="104" width="60" height="20" rx="3" fill="#00554c" opacity="0.8"/>
      {/* Chart */}
      <rect x="240" y="170" width="500" height="200" rx="8" fill="#ffffff" stroke="#ebeef3" strokeWidth="1"/>
      <polyline points="260,340 320,310 380,320 440,280 500,260 560,290 620,240 680,220 720,250" stroke="#00535b" strokeWidth="2.5" fill="none" strokeLinecap="round"/>
      <polyline points="260,340 320,330 380,335 440,310 500,300 560,315 620,290 680,275 720,285" stroke="#8e4e14" strokeWidth="2" fill="none" strokeLinecap="round" opacity="0.6"/>
      {/* Table */}
      <rect x="240" y="385" width="500" height="36" rx="4" fill="#f1f4f9"/>
      <rect x="256" y="393" width="80" height="8" rx="2" fill="#3e494a" opacity="0.4"/>
      <rect x="400" y="393" width="60" height="8" rx="2" fill="#3e494a" opacity="0.3"/>
      <rect x="520" y="393" width="40" height="8" rx="2" fill="#00535b" opacity="0.5"/>
      <rect x="620" y="391" width="50" height="14" rx="7" fill="#00554c" opacity="0.2"/>
    </svg>
  );
}

// --- Main Component ---

export function MarketingLanding() {
  const [lang, setLang] = useState<"id" | "en">("id");

  const t = lang === "id" ? ID_TEXTS : EN_TEXTS;

  return (
    <div className="min-h-screen bg-[#f7f9ff] text-[#181c20] overflow-x-hidden">
      {/* Header */}
      <header className="bg-white/90 backdrop-blur-lg border-b border-[#bec8ca]/20 sticky top-0 z-50">
        <div className="max-w-[1280px] mx-auto flex justify-between items-center px-4 md:px-10 h-16 relative">
          <span className="text-xl md:text-2xl text-[#00535b] tracking-tight font-bold">Midsite</span>
          <nav className="hidden lg:flex gap-7 items-center absolute left-1/2 -translate-x-1/2">
            <a href="#features" className="text-sm text-[#3e494a] hover:text-[#00535b] transition-colors font-medium">Features</a>
            <a href="#pricing" className="text-sm text-[#3e494a] hover:text-[#00535b] transition-colors font-medium">Pricing</a>
            <a href="#testimonials" className="text-sm text-[#3e494a] hover:text-[#00535b] transition-colors font-medium">Testimonials</a>
            <a href="#integrations" className="text-sm text-[#3e494a] hover:text-[#00535b] transition-colors font-medium">Integrations</a>
            <a href="#faq" className="text-sm text-[#3e494a] hover:text-[#00535b] transition-colors font-medium">FAQ</a>
          </nav>
          <div className="flex items-center gap-3">
            <a href="http://localhost:3001/login" className="hidden md:block text-sm text-[#00535b] font-semibold hover:underline">Log In</a>
            <a href="http://localhost:3001/login?mode=signup" className="bg-[#00535b] text-white text-sm font-semibold px-5 py-2.5 rounded-lg hover:bg-[#006d77] transition-colors shadow-sm">
              {t.cta}
            </a>
          </div>
        </div>
      </header>

      {/* Hero */}
      <section className="relative">
        <div className="absolute inset-0 bg-gradient-to-b from-[#006d77]/3 to-transparent pointer-events-none" />
        <div className="max-w-[1280px] mx-auto px-4 md:px-10 pt-20 pb-24 md:pt-28 md:pb-36 relative">
          <AnimatedSection className="max-w-3xl mx-auto text-center">
            <h1 className="text-3xl md:text-[3.25rem] font-bold text-[#181c20] leading-tight tracking-tight">
              {t.heroTitle}
            </h1>
            <p className="mt-5 text-base md:text-lg text-[#3e494a] max-w-2xl mx-auto leading-relaxed">
              {t.heroSub}
            </p>
            <div className="mt-8 flex flex-col sm:flex-row gap-3 justify-center">
              <a href="http://localhost:3001/login?mode=signup" className="bg-[#00535b] text-white text-base font-semibold px-8 py-3.5 rounded-xl hover:bg-[#006d77] transition-all shadow-lg shadow-[#006d77]/20 hover:shadow-xl hover:-translate-y-0.5">
                {t.heroBtn1}
              </a>
              <a href="http://demo.localhost:3000" className="border border-[#bec8ca] text-[#181c20] text-base font-medium px-8 py-3.5 rounded-xl hover:bg-white hover:border-[#00535b]/30 transition-all">
                {t.heroBtn2}
              </a>
            </div>
          </AnimatedSection>

          {/* Hero Illustration */}
          <AnimatedSection className="mt-14 md:mt-20 max-w-5xl mx-auto relative" delay={200}>
            <div className="rounded-2xl border border-[#bec8ca]/30 bg-white shadow-2xl shadow-[#006d77]/8 overflow-hidden">
              <HeroIllustration />
            </div>
            {/* Floating stats */}
            <div className="absolute -bottom-5 left-4 md:left-10 bg-white rounded-xl border border-[#bec8ca]/30 shadow-lg px-5 py-3 flex items-center gap-3 animate-float">
              <span className="material-symbols-outlined text-[#00535b]">trending_up</span>
              <div>
                <p className="text-[11px] text-[#6f797a]">Rata-rata Peningkatan</p>
                <p className="text-sm font-bold text-[#00535b]">+45% Penjualan</p>
              </div>
            </div>
            <div className="absolute -bottom-5 right-4 md:right-10 bg-white rounded-xl border border-[#bec8ca]/30 shadow-lg px-5 py-3 flex items-center gap-3 animate-float" style={{ animationDelay: "1s" }}>
              <span className="material-symbols-outlined text-[#8e4e14]">groups</span>
              <div>
                <p className="text-[11px] text-[#6f797a]">Merchant Aktif</p>
                <p className="text-sm font-bold text-[#8e4e14]">2.500+</p>
              </div>
            </div>
          </AnimatedSection>
        </div>
      </section>

      {/* Features */}
      <section id="features" className="bg-white py-20 md:py-28">
        <div className="max-w-[1280px] mx-auto px-4 md:px-10">
          <AnimatedSection className="text-center mb-14">
            <h2 className="text-2xl md:text-[2.5rem] font-bold text-[#181c20] leading-tight">{t.featuresTitle}</h2>
            <p className="mt-4 text-base text-[#3e494a] max-w-xl mx-auto">{t.featuresSub}</p>
          </AnimatedSection>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            {FEATURES.map((f, i) => (
              <AnimatedSection key={f.title} delay={i * 150}>
                <article className="group h-full p-7 rounded-2xl border border-[#bec8ca]/20 bg-gradient-to-b from-[#f7f9ff] to-white hover:shadow-xl hover:shadow-[#006d77]/5 hover:border-[#00535b]/20 transition-all duration-300">
                  <div className="w-12 h-12 rounded-xl bg-[#006d77]/8 flex items-center justify-center mb-5 group-hover:bg-[#006d77]/12 group-hover:scale-110 transition-all">
                    <span className="material-symbols-outlined text-[#00535b] text-[24px]">{f.icon}</span>
                  </div>
                  <h3 className="text-lg font-bold text-[#181c20]">{f.title}</h3>
                  <p className="mt-2 text-sm text-[#3e494a] leading-relaxed">{f.desc}</p>
                  <div className="mt-5 rounded-xl bg-gradient-to-br from-[#006d77]/4 to-[#ebeef3]/50 h-36 flex items-center justify-center border border-[#bec8ca]/20">
                    <span className="material-symbols-outlined text-[48px] text-[#006d77]/15">{f.illustration}</span>
                  </div>
                </article>
              </AnimatedSection>
            ))}
          </div>
        </div>
      </section>

      {/* Pricing */}
      <section id="pricing" className="py-20 md:py-28 bg-gradient-to-b from-[#f7f9ff] to-white">
        <div className="max-w-[1280px] mx-auto px-4 md:px-10">
          <AnimatedSection className="text-center mb-14">
            <h2 className="text-2xl md:text-[2.5rem] font-bold text-[#181c20] leading-tight">{t.pricingTitle}</h2>
            <p className="mt-4 text-base text-[#3e494a] max-w-xl mx-auto">{t.pricingSub}</p>
          </AnimatedSection>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
            {/* Starter */}
            <AnimatedSection delay={0}>
              <PricingCard name="Starter" price="Gratis" period="selamanya" features={["5 produk", "Unlimited varian", "1 admin", "Subdomain gratis", "Checkout & pembayaran", "1 template"]} cta="Mulai Gratis" href="http://localhost:3001/login?mode=signup" />
            </AnimatedSection>
            {/* Basic */}
            <AnimatedSection delay={100}>
              <PricingCard name="Basic" price="Rp 49K" period="/bulan" features={["100 produk", "Unlimited varian", "3 staff", "1 custom domain", "Voucher & diskon", "Email notifikasi", "Laporan penjualan", "Chat support"]} cta="Pilih Basic" href="http://localhost:3001/login?mode=signup" />
            </AnimatedSection>
            {/* Pro */}
            <AnimatedSection delay={200}>
              <PricingCard name="Pro" price="Rp 199K" period="/bulan" popular features={["1.000 produk", "Unlimited varian", "10 staff", "3 custom domain", "Analytics lanjutan", "Voucher & diskon", "Multi template", "Export CSV", "Priority + WhatsApp support"]} cta="Pilih Pro" href="http://localhost:3001/login?mode=signup" />
            </AnimatedSection>
            {/* Business */}
            <AnimatedSection delay={300}>
              <PricingCard name="Business" price="Rp 499K" period="/bulan" features={["Unlimited produk", "Unlimited staff", "10 custom domain", "Semua fitur Pro", "Dedicated manager", "API access", "White-label (no branding)", "SLA 99.9%"]} cta="Hubungi Sales" href="http://localhost:3001/login?mode=signup" />
            </AnimatedSection>
          </div>
        </div>
      </section>

      {/* Social Proof */}
      <section className="py-10 border-y border-[#bec8ca]/20 bg-white">
        <div className="max-w-[1280px] mx-auto px-4 md:px-10">
          <p className="text-center text-xs uppercase tracking-widest text-[#6f797a] mb-5">Dipercaya oleh UMKM Indonesia</p>
          <div className="flex flex-wrap justify-center gap-8 md:gap-14 items-center">
            {BRANDS.map((b) => (
              <span key={b} className="text-xl font-bold text-[#3e494a]/30 tracking-tight hover:text-[#3e494a]/60 transition-colors">{b}</span>
            ))}
          </div>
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
                  <p className="text-sm text-[#3e494a] leading-relaxed">&ldquo;{item.quote}&rdquo;</p>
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
            <div className="mt-12 grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-7 gap-4">
              {INTEGRATIONS.map((item) => (
                <div key={item.name} className="flex flex-col items-center gap-2 p-4 rounded-xl border border-[#bec8ca]/20 bg-[#f7f9ff] hover:bg-white hover:shadow-md hover:border-[#00535b]/20 transition-all">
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
            {FAQS.map((faq, i) => (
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

      {/* About / CTA */}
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
            <p className="mt-6 text-sm text-white/60">Setup gratis dalam 5 menit. Tanpa kartu kredit.</p>
          </AnimatedSection>
        </div>
      </section>

      {/* Footer */}
      <footer className="bg-white border-t border-[#bec8ca]/20 py-14">
        <div className="max-w-[1280px] mx-auto px-4 md:px-10">
          <div className="grid grid-cols-1 md:grid-cols-4 gap-10">
            <div>
              <span className="text-xl font-bold text-[#00535b]">Midsite</span>
              <p className="mt-3 text-sm text-[#6f797a] leading-relaxed">
                Platform e-commerce Indonesia untuk UMKM yang ingin tumbuh dan bersaing di pasar digital.
              </p>
            </div>
            <div>
              <h4 className="text-sm font-semibold text-[#181c20] mb-4">Produk</h4>
              <ul className="space-y-2.5 text-sm text-[#6f797a]">
                <li><a href="#features" className="hover:text-[#00535b] transition-colors">Features</a></li>
                <li><a href="#pricing" className="hover:text-[#00535b] transition-colors">Pricing</a></li>
                <li><a href="#integrations" className="hover:text-[#00535b] transition-colors">Integrations</a></li>
                <li><a href="http://demo.localhost:3000" className="hover:text-[#00535b] transition-colors">Demo</a></li>
              </ul>
            </div>
            <div>
              <h4 className="text-sm font-semibold text-[#181c20] mb-4">Support</h4>
              <ul className="space-y-2.5 text-sm text-[#6f797a]">
                <li><a href="#faq" className="hover:text-[#00535b] transition-colors">FAQ</a></li>
                <li><a href="/help" className="hover:text-[#00535b] transition-colors">Help Center</a></li>
                <li><a href="#" className="hover:text-[#00535b] transition-colors">Status</a></li>
              </ul>
            </div>
            <div>
              <h4 className="text-sm font-semibold text-[#181c20] mb-4">Legal</h4>
              <ul className="space-y-2.5 text-sm text-[#6f797a]">
                <li><a href="/privacy" className="hover:text-[#00535b] transition-colors">Privacy Policy</a></li>
                <li><a href="/terms" className="hover:text-[#00535b] transition-colors">Terms of Service</a></li>
              </ul>
            </div>
          </div>
          <div className="mt-12 pt-6 border-t border-[#bec8ca]/20 flex flex-col sm:flex-row justify-between items-center gap-4">
            <p className="text-xs text-[#6f797a]">Â© 2026 Midsite. All rights reserved.</p>
            <div className="flex items-center gap-1 text-xs">
              <button onClick={() => setLang("id")} className={`px-2.5 py-1 rounded-full transition-colors ${lang === "id" ? "bg-[#00535b] text-white" : "text-[#6f797a] hover:text-[#00535b]"}`}>ID</button>
              <button onClick={() => setLang("en")} className={`px-2.5 py-1 rounded-full transition-colors ${lang === "en" ? "bg-[#00535b] text-white" : "text-[#6f797a] hover:text-[#00535b]"}`}>EN</button>
            </div>
          </div>
        </div>
      </footer>

      {/* Float animation keyframes */}
      <style>{`
        @keyframes float { 0%,100% { transform: translateY(0); } 50% { transform: translateY(-6px); } }
        .animate-float { animation: float 3s ease-in-out infinite; }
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
      {popular && <span className="absolute -top-3 left-1/2 -translate-x-1/2 bg-[#00535b] text-white text-[11px] font-semibold px-3 py-1 rounded-full">Paling Populer</span>}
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

// --- i18n Texts ---

const ID_TEXTS = {
  cta: "Coba Gratis",
  heroTitle: "Bangun Toko Online Premium Anda dalam Hitungan Menit.",
  heroSub: "Platform e-commerce Indonesia yang dirancang untuk UMKM. Mudah dipakai, harga terjangkau, fitur lengkap.",
  heroBtn1: "Mulai Uji Coba Gratis",
  heroBtn2: "Lihat Demo",
  featuresTitle: "Fitur Unggulan untuk UMKM",
  featuresSub: "Semua yang Anda butuhkan untuk jualan online, dalam satu platform yang simpel.",
  pricingTitle: "Harga Terjangkau, Tanpa Biaya Tersembunyi",
  pricingSub: "Mulai gratis selamanya. Upgrade kapan saja sesuai pertumbuhan bisnis.",
  testimonialsTitle: "Apa Kata Merchant Kami",
  integrationsTitle: "Terhubung dengan Ekosistem Terpercaya",
  integrationsSub: "Pengiriman dan pembayaran terintegrasi langsung â€” tanpa setup rumit.",
  faqTitle: "Pertanyaan yang Sering Diajukan",
  ctaTitle: "Siap Memulai Jualan Online?",
  ctaSub: "Bergabung dengan ribuan UMKM yang sudah tumbuh bersama Midsite. Buat toko pertama Anda sekarang â€” gratis, tanpa kartu kredit.",
  ctaBtn: "Daftar Gratis Sekarang",
};

const EN_TEXTS = {
  cta: "Try Free",
  heroTitle: "Build Your Premium Online Store in Minutes.",
  heroSub: "Indonesian e-commerce platform built for SMEs. Easy to use, affordable pricing, complete features.",
  heroBtn1: "Start Free Trial",
  heroBtn2: "View Demo",
  featuresTitle: "Powerful Features for SMEs",
  featuresSub: "Everything you need to sell online, in one simple platform.",
  pricingTitle: "Affordable Pricing, No Hidden Fees",
  pricingSub: "Start free forever. Upgrade anytime as your business grows.",
  testimonialsTitle: "What Our Merchants Say",
  integrationsTitle: "Connected to a Trusted Ecosystem",
  integrationsSub: "Shipping and payments integrated directly â€” no complex setup.",
  faqTitle: "Frequently Asked Questions",
  ctaTitle: "Ready to Start Selling Online?",
  ctaSub: "Join thousands of SMEs growing with Midsite. Create your first store now â€” free, no credit card required.",
  ctaBtn: "Sign Up Free Now",
};
