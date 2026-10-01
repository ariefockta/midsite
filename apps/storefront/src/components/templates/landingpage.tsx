"use client";

import { useState, useEffect } from "react";
import Link from "next/link";
import type { ContentSettings } from "@/lib/theme";

interface LandingPageContent {
  // Section 1: Problem Setup
  headline: string;
  subheadline: string;
  heroImage: string;
  agitate: string;
  ctaText: string;
  ctaLink: string;
  // Section 2: Benefits
  benefitsHeadline: string;
  benefits: string[];
  // Section 3: Product Bridging
  bridgeHeadline: string;
  bridgeImage: string;
  bridgeDescription: string;
  // Section 4: Bonuses
  bonusHeadline: string;
  bonuses: Array<{ title: string; value: string; description: string; image: string }>;
  // Section 5: Social Proof
  proofHeadline: string;
  proofDescription: string;
  testimonials: Array<{ image: string; caption: string }>;
  // Section 6: Offer Stack
  offerHeadline: string;
  offerImage: string;
  valueItems: Array<{ label: string; value: string }>;
  totalValue: string;
  actualPrice: string;
  scarcityText: string;
  countdownMinutes: number;
  // Section 7: Handling Objection
  objectionText: string;
  // General
  productName: string;
  primaryColor: string;
  whatsappNumber: string;
}

interface Props {
  tenantName: string;
  content?: ContentSettings;
  landingPage?: Partial<LandingPageContent>;
  whatsappNumber?: string;
  primaryColor?: string;
}

const DEFAULT_LP: LandingPageContent = {
  headline: "Bingung Gimana Cara Meningkatkan Penjualan Online?",
  subheadline: "Tinggal ikuti panduan ini, hasilnya langsung terasa dalam 7 hari!",
  heroImage: "",
  agitate: "Setiap hari yang berlalu tanpa strategi yang tepat, Anda kehilangan potensi customer yang seharusnya bisa membeli produk Anda.",
  ctaText: "AKU MAU SOLUSINYA!",
  ctaLink: "",
  benefitsHeadline: "Yang Akan Kamu Dapatkan",
  benefits: [
    "Strategi proven yang sudah digunakan 1000+ seller",
    "Template siap pakai untuk meningkatkan konversi",
    "Cara mendapatkan customer tanpa iklan berbayar",
    "Teknik closing yang membuat customer bilang 'iya'",
    "Support grup eksklusif untuk diskusi strategi",
  ],
  bridgeHeadline: "Masalah yang Sering Dialami Seller Online",
  bridgeImage: "",
  bridgeDescription: "Sebuah panduan yang praktis dan mudah dipahami, namun sangat POWERFUL untuk meningkatkan penjualan Anda, sehingga bisnis online Anda bisa berkembang tanpa ribet.",
  bonusHeadline: "BONUS KHUSUS HARI INI!",
  bonuses: [
    { title: "Bonus #1: Template Chat Closing", value: "Rp 150.000", description: "Script chat yang sudah terbukti meningkatkan closing rate.", image: "" },
    { title: "Bonus #2: Panduan Copywriting", value: "Rp 200.000", description: "Cara menulis deskripsi produk yang menjual.", image: "" },
    { title: "Bonus #3: Video Tutorial", value: "Rp 300.000", description: "Step by step setup toko online dari nol.", image: "" },
  ],
  proofHeadline: "Mereka yang Sudah Merasakan Manfaatnya",
  proofDescription: "Hasil nyata dari customer yang sudah action",
  testimonials: [],
  offerHeadline: "Yang Akan Kamu DAPATKAN",
  offerImage: "",
  valueItems: [
    { label: "Produk Utama", value: "Rp 500.000" },
    { label: "Bonus #1", value: "Rp 150.000" },
    { label: "Bonus #2", value: "Rp 200.000" },
    { label: "Bonus #3", value: "Rp 300.000" },
  ],
  totalValue: "Rp 1.150.000",
  actualPrice: "Rp 99.000",
  scarcityText: "Diskon hanya berlaku sebelum waktu habis!",
  countdownMinutes: 60,
  objectionText: "Bayangkan... Kita selalu percaya bahwa waktu adalah hal yang lebih berharga daripada uang, betul? Karena waktu yang terlewat tidak bisa didapatkan kembali. Investasi kecil ini akan menjadi tidak ternilai jika dibandingkan dengan masalah yang terus berulang. Buatlah pilihanmu sekarang juga.",
  productName: "Produk",
  primaryColor: "#00535b",
  whatsappNumber: "",
};

export function TemplateLandingPage({ tenantName, content, landingPage, whatsappNumber = "", primaryColor = "#00535b" }: Props) {
  const lp: LandingPageContent = { ...DEFAULT_LP, ...landingPage, whatsappNumber, primaryColor };
  const ctaHref = lp.whatsappNumber
    ? `https://wa.me/${lp.whatsappNumber.replace(/^0/, "62")}?text=${encodeURIComponent(`Halo, saya mau order ${lp.productName}`)}`
    : lp.ctaLink || "#";

  return (
    <div className="min-h-screen bg-white text-gray-900">
      {/* SECTION 1: Problem Setup */}
      <section className="px-4 py-12 md:py-20 text-center max-w-3xl mx-auto">
        <h1 className="text-2xl md:text-4xl font-extrabold leading-tight tracking-tight">
          {lp.headline}
        </h1>
        <p className="mt-4 text-base md:text-lg text-gray-600 leading-relaxed max-w-2xl mx-auto">
          {lp.subheadline}
        </p>
        {lp.heroImage && (
          <div className="mt-8 rounded-2xl overflow-hidden shadow-xl mx-auto max-w-md">
            <img src={lp.heroImage} alt={lp.productName} className="w-full h-auto" />
          </div>
        )}
        <div className="mt-8 p-6 rounded-2xl bg-red-50 border border-red-100 text-left md:text-center">
          <p className="text-base md:text-lg text-red-800 leading-relaxed font-medium italic">
            {lp.agitate}
          </p>
        </div>
        <a
          href={ctaHref}
          target={lp.whatsappNumber ? "_blank" : undefined}
          rel={lp.whatsappNumber ? "noopener noreferrer" : undefined}
          className="mt-8 inline-flex items-center gap-3 px-8 py-4 rounded-full text-white font-bold text-lg shadow-lg hover:shadow-xl hover:-translate-y-0.5 transition-all"
          style={{ backgroundColor: lp.primaryColor }}
        >
          {lp.whatsappNumber && <WhatsAppIcon />}
          {lp.ctaText}
        </a>
      </section>

      {/* SECTION 2: Benefits */}
      <section className="px-4 py-12 md:py-16 bg-gray-50">
        <div className="max-w-2xl mx-auto">
          <h2 className="text-xl md:text-3xl font-bold text-center mb-8">
            {lp.benefitsHeadline}
          </h2>
          <div className="space-y-4">
            {lp.benefits.map((benefit, i) => (
              <div key={i} className="flex items-start gap-4 p-4 bg-white rounded-xl shadow-sm border border-gray-100">
                <span className="flex-shrink-0 w-8 h-8 rounded-full flex items-center justify-center text-white font-bold text-sm" style={{ backgroundColor: lp.primaryColor }}>
                  ✓
                </span>
                <p className="text-base text-gray-700 leading-relaxed pt-1">{benefit}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* SECTION 3: Product Bridging */}
      <section className="px-4 py-12 md:py-16">
        <div className="max-w-3xl mx-auto text-center">
          <h2 className="text-xl md:text-3xl font-bold mb-6" style={{ color: lp.primaryColor }}>
            {lp.bridgeHeadline}
          </h2>
          {lp.bridgeImage && (
            <div className="my-8 rounded-2xl overflow-hidden shadow-lg mx-auto max-w-md">
              <img src={lp.bridgeImage} alt="" className="w-full h-auto" />
            </div>
          )}
          <p className="text-base md:text-lg text-gray-600 leading-relaxed max-w-2xl mx-auto">
            {lp.bridgeDescription}
          </p>
          <a
            href={ctaHref}
            target={lp.whatsappNumber ? "_blank" : undefined}
            rel={lp.whatsappNumber ? "noopener noreferrer" : undefined}
            className="mt-8 inline-flex items-center gap-3 px-8 py-4 rounded-full text-white font-bold text-lg shadow-lg hover:shadow-xl hover:-translate-y-0.5 transition-all"
            style={{ backgroundColor: lp.primaryColor }}
          >
            {lp.whatsappNumber && <WhatsAppIcon />}
            {lp.ctaText}
          </a>
        </div>
      </section>

      {/* SECTION 4: Bonuses */}
      {lp.bonuses.length > 0 && (
        <section className="px-4 py-12 md:py-16 bg-amber-50">
          <div className="max-w-3xl mx-auto">
            <h2 className="text-xl md:text-3xl font-bold text-center mb-10 text-amber-900">
              🎁 {lp.bonusHeadline}
            </h2>
            <div className="space-y-6">
              {lp.bonuses.map((bonus, i) => (
                <div key={i} className="flex gap-5 p-5 bg-white rounded-2xl shadow-sm border border-amber-100">
                  {bonus.image ? (
                    <img src={bonus.image} alt={bonus.title} className="w-24 h-24 md:w-32 md:h-32 rounded-xl object-cover flex-shrink-0" />
                  ) : (
                    <div className="w-24 h-24 md:w-32 md:h-32 rounded-xl bg-amber-100 flex items-center justify-center flex-shrink-0">
                      <span className="text-3xl">📦</span>
                    </div>
                  )}
                  <div className="flex-1 min-w-0">
                    <h3 className="font-bold text-base md:text-lg text-gray-900">{bonus.title}</h3>
                    <p className="text-sm text-amber-700 font-semibold mt-1">(Senilai {bonus.value})</p>
                    <p className="text-sm text-gray-600 mt-2 leading-relaxed">{bonus.description}</p>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </section>
      )}

      {/* SECTION 5: Social Proof */}
      {lp.testimonials.length > 0 && (
        <section className="px-4 py-12 md:py-16">
          <div className="max-w-3xl mx-auto text-center">
            <h2 className="text-xl md:text-3xl font-bold mb-3">{lp.proofHeadline}</h2>
            <p className="text-base text-gray-600 italic mb-8">&ldquo;{lp.proofDescription}&rdquo;</p>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {lp.testimonials.map((t, i) => (
                <div key={i} className="rounded-2xl overflow-hidden shadow-md border border-gray-100">
                  {t.image && <img src={t.image} alt={t.caption} className="w-full h-auto" />}
                  {t.caption && <p className="p-3 text-sm text-gray-600 bg-gray-50">{t.caption}</p>}
                </div>
              ))}
            </div>
          </div>
        </section>
      )}

      {/* SECTION 6: Offer Stack */}
      <section className="px-4 py-12 md:py-16 bg-gray-900 text-white">
        <div className="max-w-2xl mx-auto text-center">
          <h2 className="text-xl md:text-3xl font-bold mb-8">{lp.offerHeadline}</h2>
          {lp.offerImage && (
            <div className="mb-8 rounded-2xl overflow-hidden mx-auto max-w-sm">
              <img src={lp.offerImage} alt="" className="w-full h-auto" />
            </div>
          )}
          {/* Value Stack */}
          <div className="space-y-3 text-left max-w-md mx-auto mb-8">
            {lp.valueItems.map((item, i) => (
              <div key={i} className="flex justify-between items-center py-2 border-b border-white/10">
                <span className="flex items-center gap-2">
                  <span className="text-green-400">✓</span> {item.label}
                </span>
                <span className="text-white/60 line-through text-sm">{item.value}</span>
              </div>
            ))}
            <div className="flex justify-between items-center py-3 border-t-2 border-white/30 font-bold text-lg">
              <span>Total Nilai</span>
              <span className="line-through text-white/50">{lp.totalValue}</span>
            </div>
          </div>
          {/* Offering */}
          <div className="mb-8">
            <p className="text-white/70 mb-2">Khusus Hari Ini, Menjadi Hanya</p>
            <p className="text-4xl md:text-5xl font-black" style={{ color: "#4ade80" }}>
              {lp.actualPrice}
            </p>
          </div>
          {/* Countdown */}
          <CountdownTimer minutes={lp.countdownMinutes} />
          <p className="mt-4 text-sm text-white/60">{lp.scarcityText}</p>
          {/* CTA */}
          <a
            href={ctaHref}
            target={lp.whatsappNumber ? "_blank" : undefined}
            rel={lp.whatsappNumber ? "noopener noreferrer" : undefined}
            className="mt-8 inline-flex items-center gap-3 px-10 py-5 rounded-full text-white font-bold text-xl shadow-2xl hover:shadow-3xl hover:-translate-y-1 transition-all animate-pulse"
            style={{ backgroundColor: "#25D366" }}
          >
            <WhatsAppIcon />
            {lp.ctaText}
          </a>
        </div>
      </section>

      {/* SECTION 7: Handling Objection */}
      <section className="px-4 py-12 md:py-16">
        <div className="max-w-2xl mx-auto text-center">
          <p className="text-base md:text-lg text-gray-700 leading-relaxed whitespace-pre-line">
            {lp.objectionText}
          </p>
          <a
            href={ctaHref}
            target={lp.whatsappNumber ? "_blank" : undefined}
            rel={lp.whatsappNumber ? "noopener noreferrer" : undefined}
            className="mt-8 inline-flex items-center gap-3 px-8 py-4 rounded-full text-white font-bold text-lg shadow-lg hover:shadow-xl hover:-translate-y-0.5 transition-all"
            style={{ backgroundColor: lp.primaryColor }}
          >
            {lp.whatsappNumber && <WhatsAppIcon />}
            {lp.ctaText}
          </a>
        </div>
      </section>

      {/* Footer */}
      <footer className="px-4 py-6 bg-gray-100 text-center">
        <p className="text-sm text-gray-500">© 2026 {tenantName}. Powered by Midsite.</p>
      </footer>
    </div>
  );
}

function WhatsAppIcon() {
  return (
    <svg className="w-5 h-5 fill-current" viewBox="0 0 24 24"><path d="M17.472 14.382c-.297-.149-1.758-.867-2.03-.967-.273-.099-.471-.148-.67.15-.197.297-.767.966-.94 1.164-.173.199-.347.223-.644.075-.297-.15-1.255-.463-2.39-1.475-.883-.788-1.48-1.761-1.653-2.059-.173-.297-.018-.458.13-.606.134-.133.298-.347.446-.52.149-.174.198-.298.298-.497.099-.198.05-.371-.025-.52-.075-.149-.669-1.612-.916-2.207-.242-.579-.487-.5-.669-.51-.173-.008-.371-.01-.57-.01-.198 0-.52.074-.792.372-.272.297-1.04 1.016-1.04 2.479 0 1.462 1.065 2.875 1.213 3.074.149.198 2.096 3.2 5.077 4.487.709.306 1.262.489 1.694.625.712.227 1.36.195 1.871.118.571-.085 1.758-.719 2.006-1.413.248-.694.248-1.289.173-1.413-.074-.124-.272-.198-.57-.347m-5.421 7.403h-.004a9.87 9.87 0 01-5.031-1.378l-.361-.214-3.741.982.998-3.648-.235-.374a9.86 9.86 0 01-1.51-5.26c.001-5.45 4.436-9.884 9.888-9.884 2.64 0 5.122 1.03 6.988 2.898a9.825 9.825 0 012.893 6.994c-.003 5.45-4.437 9.884-9.885 9.884m8.413-18.297A11.815 11.815 0 0012.05 0C5.495 0 .16 5.335.157 11.892c0 2.096.547 4.142 1.588 5.945L.057 24l6.305-1.654a11.882 11.882 0 005.683 1.448h.005c6.554 0 11.89-5.335 11.893-11.893a11.821 11.821 0 00-3.48-8.413z"/></svg>
  );
}

function CountdownTimer({ minutes }: { minutes: number }) {
  const [timeLeft, setTimeLeft] = useState(minutes * 60);

  useEffect(() => {
    const stored = sessionStorage.getItem("lp_countdown_end");
    const end = stored ? Number(stored) : Date.now() + minutes * 60 * 1000;
    if (!stored) sessionStorage.setItem("lp_countdown_end", String(end));

    const tick = () => {
      const diff = Math.max(0, Math.floor((end - Date.now()) / 1000));
      setTimeLeft(diff);
    };
    tick();
    const id = setInterval(tick, 1000);
    return () => clearInterval(id);
  }, [minutes]);

  const hrs = Math.floor(timeLeft / 3600);
  const mins = Math.floor((timeLeft % 3600) / 60);
  const secs = timeLeft % 60;

  return (
    <div className="flex justify-center gap-3">
      {[
        { val: hrs, label: "JAM" },
        { val: mins, label: "MENIT" },
        { val: secs, label: "DETIK" },
      ].map((unit) => (
        <div key={unit.label} className="flex flex-col items-center">
          <span className="w-16 h-16 md:w-20 md:h-20 rounded-xl bg-red-600 text-white flex items-center justify-center text-2xl md:text-3xl font-black">
            {String(unit.val).padStart(2, "0")}
          </span>
          <span className="text-[10px] mt-1 text-white/60 font-semibold tracking-wider">{unit.label}</span>
        </div>
      ))}
    </div>
  );
}
