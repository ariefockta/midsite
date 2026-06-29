"use client";

import { useState, useTransition } from "react";

export interface ContentData {
  hero: {
    headline: string;
    subtitle: string;
    buttonText: string;
    buttonLink: string;
    imageUrl: string;
  };
  navbar: {
    logoText: string;
    showShop: boolean;
    showFaq: boolean;
    showTrack: boolean;
  };
  featured: {
    enabled: boolean;
    title: string;
    subtitle: string;
    limit: number;
  };
  footer: {
    description: string;
    email: string;
    phone: string;
    showBranding: boolean;
  };
}

interface Props {
  tenantId: string;
  tenantName: string;
  initialContent: ContentData;
  action: (formData: FormData) => Promise<{ ok: boolean; error?: string }>;
}

export default function ContentForm({ tenantId, tenantName, initialContent, action }: Props) {
  const [isPending, startTransition] = useTransition();
  const [saved, setSaved] = useState(false);
  const [error, setError] = useState("");

  // Hero
  const [heroHeadline, setHeroHeadline] = useState(initialContent.hero.headline);
  const [heroSubtitle, setHeroSubtitle] = useState(initialContent.hero.subtitle);
  const [heroButtonText, setHeroButtonText] = useState(initialContent.hero.buttonText);
  const [heroButtonLink, setHeroButtonLink] = useState(initialContent.hero.buttonLink);
  const [heroImageUrl, setHeroImageUrl] = useState(initialContent.hero.imageUrl);
  const [isUploadingHero, setIsUploadingHero] = useState(false);

  // Navbar
  const [navLogoText, setNavLogoText] = useState(initialContent.navbar.logoText);
  const [navShowShop, setNavShowShop] = useState(initialContent.navbar.showShop);
  const [navShowFaq, setNavShowFaq] = useState(initialContent.navbar.showFaq);
  const [navShowTrack, setNavShowTrack] = useState(initialContent.navbar.showTrack);

  // Featured products
  const [featuredEnabled] = useState(initialContent.featured.enabled);
  const [featuredTitle] = useState(initialContent.featured.title);
  const [featuredSubtitle] = useState(initialContent.featured.subtitle);
  const [featuredLimit] = useState(String(initialContent.featured.limit));

  // Footer
  const [footerDesc, setFooterDesc] = useState(initialContent.footer.description);
  const [footerEmail, setFooterEmail] = useState(initialContent.footer.email);
  const [footerPhone, setFooterPhone] = useState(initialContent.footer.phone);
  const [footerShowBranding, setFooterShowBranding] = useState(initialContent.footer.showBranding);

  function handleSave() {
    const fd = new FormData();
    fd.set("tenant_id", tenantId);
    fd.set("hero_headline", heroHeadline);
    fd.set("hero_subtitle", heroSubtitle);
    fd.set("hero_button_text", heroButtonText);
    fd.set("hero_button_link", heroButtonLink);
    fd.set("hero_image_url", heroImageUrl);
    fd.set("navbar_logo_text", navLogoText);
    if (navShowShop) fd.set("navbar_show_shop", "on");
    if (navShowFaq) fd.set("navbar_show_faq", "on");
    if (navShowTrack) fd.set("navbar_show_track", "on");
    if (featuredEnabled) fd.set("featured_enabled", "on");
    fd.set("featured_title", featuredTitle);
    fd.set("featured_subtitle", featuredSubtitle);
    fd.set("featured_limit", featuredLimit);
    fd.set("footer_description", footerDesc);
    fd.set("footer_email", footerEmail);
    fd.set("footer_phone", footerPhone);
    if (footerShowBranding) fd.set("footer_show_branding", "on");

    setSaved(false);
    setError("");
    startTransition(async () => {
      const res = await action(fd);
      if (res.ok) {
        setSaved(true);
      } else {
        setError(res.error ?? "Gagal menyimpan");
      }
    });
  }

  async function handleHeroImageUpload(file: File | null) {
    if (!file) return;
    setIsUploadingHero(true);
    setError("");

    try {
      const fd = new FormData();
      fd.set("file", file);

      const res = await fetch("/api/upload", { method: "POST", body: fd });
      const data = await res.json();

      if (!res.ok) {
        setError(data?.error ?? "Gagal upload gambar hero");
        return;
      }

      setHeroImageUrl(data.absoluteUrl ?? data.url ?? "");
    } catch {
      setError("Gagal upload gambar hero");
    } finally {
      setIsUploadingHero(false);
    }
  }

  return (
    <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
      {/* Form panel */}
      <div className="lg:col-span-1 space-y-6">
        {/* Hero Section */}
        <div className="bg-surface-container-lowest rounded-2xl border border-outline-variant/20 p-5 shadow-card">
          <h2 className="text-title-lg text-on-surface mb-4 flex items-center gap-2">
            <span className="material-symbols-outlined text-primary">view_carousel</span>
            Hero Section
          </h2>
          <div className="space-y-4">
            <div>
              <label className="text-label-sm font-label text-on-surface-variant">Headline</label>
              <input
                type="text"
                maxLength={100}
                value={heroHeadline}
                onChange={(e) => setHeroHeadline(e.target.value)}
                placeholder="Contoh: Selamat Datang di Toko Kami"
                className="mt-1 w-full px-4 py-3 rounded-xl border border-outline-variant/30 bg-surface-container-lowest text-body-md text-on-surface focus:border-primary focus:ring-1 focus:ring-primary/30 outline-none transition-all"
              />
              <p className="text-label-sm text-on-surface-variant mt-1">{heroHeadline.length}/100</p>
            </div>
            <div>
              <label className="text-label-sm font-label text-on-surface-variant">Subtitle</label>
              <textarea
                maxLength={200}
                rows={2}
                value={heroSubtitle}
                onChange={(e) => setHeroSubtitle(e.target.value)}
                placeholder="Contoh: Temukan produk terbaik dengan harga terjangkau"
                className="mt-1 w-full px-4 py-3 rounded-xl border border-outline-variant/30 bg-surface-container-lowest text-body-md text-on-surface focus:border-primary focus:ring-1 focus:ring-primary/30 outline-none transition-all resize-none"
              />
              <p className="text-label-sm text-on-surface-variant mt-1">{heroSubtitle.length}/200</p>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="text-label-sm font-label text-on-surface-variant">Teks Tombol</label>
                <input
                  type="text"
                  value={heroButtonText}
                  onChange={(e) => setHeroButtonText(e.target.value)}
                  placeholder="Belanja Sekarang"
                  className="mt-1 w-full px-4 py-3 rounded-xl border border-outline-variant/30 bg-surface-container-lowest text-body-md text-on-surface focus:border-primary focus:ring-1 focus:ring-primary/30 outline-none transition-all"
                />
              </div>
              <div>
                <label className="text-label-sm font-label text-on-surface-variant">Link Tombol</label>
                <input
                  type="text"
                  value={heroButtonLink}
                  onChange={(e) => setHeroButtonLink(e.target.value)}
                  placeholder="/shop"
                  className="mt-1 w-full px-4 py-3 rounded-xl border border-outline-variant/30 bg-surface-container-lowest text-body-md text-on-surface focus:border-primary focus:ring-1 focus:ring-primary/30 outline-none transition-all"
                />
              </div>
            </div>
            <div>
              <label className="text-label-sm font-label text-on-surface-variant">Gambar Hero</label>
              {heroImageUrl ? (
                <div className="mt-1 overflow-hidden rounded-xl border border-outline-variant/30 bg-surface-container-lowest">
                  <img src={heroImageUrl} alt="Gambar hero" className="h-32 w-full object-cover" />
                  <div className="flex items-center justify-between gap-2 p-3">
                    <span className="truncate text-label-sm text-on-surface-variant">Gambar headline aktif</span>
                    <button
                      type="button"
                      onClick={() => setHeroImageUrl("")}
                      className="rounded-full px-3 py-1.5 text-label-sm text-error hover:bg-error-container/20"
                    >
                      Hapus
                    </button>
                  </div>
                </div>
              ) : (
                <label className="mt-1 flex cursor-pointer flex-col items-center justify-center gap-2 rounded-xl border border-dashed border-outline-variant/60 bg-surface-container-lowest px-4 py-6 text-center hover:border-primary hover:bg-primary-container/5">
                  <span className="material-symbols-outlined text-primary">add_photo_alternate</span>
                  <span className="text-body-md text-on-surface">{isUploadingHero ? "Mengunggah..." : "Upload gambar"}</span>
                  <span className="text-label-sm text-on-surface-variant">JPG, PNG, atau WEBP. Maks. 5MB.</span>
                  <input
                    type="file"
                    accept="image/jpeg,image/png,image/webp"
                    className="sr-only"
                    disabled={isUploadingHero}
                    onChange={(e) => handleHeroImageUpload(e.target.files?.[0] ?? null)}
                  />
                </label>
              )}
            </div>
          </div>
        </div>

        {/* Navbar Section */}
        <div className="bg-surface-container-lowest rounded-2xl border border-outline-variant/20 p-5 shadow-card">
          <h2 className="text-title-lg text-on-surface mb-4 flex items-center gap-2">
            <span className="material-symbols-outlined text-primary">menu</span>
            Navigasi (Navbar)
          </h2>
          <div className="space-y-4">
            <div>
              <label className="text-label-sm font-label text-on-surface-variant">Teks Logo</label>
              <input
                type="text"
                value={navLogoText}
                onChange={(e) => setNavLogoText(e.target.value)}
                placeholder={tenantName}
                className="mt-1 w-full px-4 py-3 rounded-xl border border-outline-variant/30 bg-surface-container-lowest text-body-md text-on-surface focus:border-primary focus:ring-1 focus:ring-primary/30 outline-none transition-all"
              />
              <p className="text-label-sm text-on-surface-variant mt-1">Kosongkan untuk menggunakan nama toko: {tenantName}</p>
            </div>
            <div className="space-y-3">
              <p className="text-label-sm font-label text-on-surface-variant">Tampilkan Halaman</p>
              <label className="flex items-center gap-3 cursor-pointer">
                <input
                  type="checkbox"
                  checked={navShowShop}
                  onChange={(e) => setNavShowShop(e.target.checked)}
                  className="w-5 h-5 rounded border-outline-variant text-primary focus:ring-primary/30"
                />
                <span className="text-body-md text-on-surface">Shop (Daftar Produk)</span>
              </label>
              <label className="flex items-center gap-3 cursor-pointer">
                <input
                  type="checkbox"
                  checked={navShowFaq}
                  onChange={(e) => setNavShowFaq(e.target.checked)}
                  className="w-5 h-5 rounded border-outline-variant text-primary focus:ring-primary/30"
                />
                <span className="text-body-md text-on-surface">FAQ</span>
              </label>
              <label className="flex items-center gap-3 cursor-pointer">
                <input
                  type="checkbox"
                  checked={navShowTrack}
                  onChange={(e) => setNavShowTrack(e.target.checked)}
                  className="w-5 h-5 rounded border-outline-variant text-primary focus:ring-primary/30"
                />
                <span className="text-body-md text-on-surface">Lacak Pesanan</span>
              </label>
            </div>
          </div>
        </div>

        {/* Footer Section */}
        <div className="bg-surface-container-lowest rounded-2xl border border-outline-variant/20 p-5 shadow-card">
          <h2 className="text-title-lg text-on-surface mb-4 flex items-center gap-2">
            <span className="material-symbols-outlined text-primary">bottom_navigation</span>
            Footer
          </h2>
          <div className="space-y-4">
            <div>
              <label className="text-label-sm font-label text-on-surface-variant">Deskripsi Toko</label>
              <textarea
                rows={3}
                value={footerDesc}
                onChange={(e) => setFooterDesc(e.target.value)}
                placeholder="Toko online premium dengan sentuhan Nusantara."
                className="mt-1 w-full px-4 py-3 rounded-xl border border-outline-variant/30 bg-surface-container-lowest text-body-md text-on-surface focus:border-primary focus:ring-1 focus:ring-primary/30 outline-none transition-all resize-none"
              />
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="text-label-sm font-label text-on-surface-variant">Email Kontak</label>
                <input
                  type="email"
                  value={footerEmail}
                  onChange={(e) => setFooterEmail(e.target.value)}
                  placeholder="support@toko.com"
                  className="mt-1 w-full px-4 py-3 rounded-xl border border-outline-variant/30 bg-surface-container-lowest text-body-md text-on-surface focus:border-primary focus:ring-1 focus:ring-primary/30 outline-none transition-all"
                />
              </div>
              <div>
                <label className="text-label-sm font-label text-on-surface-variant">Telepon</label>
                <input
                  type="tel"
                  value={footerPhone}
                  onChange={(e) => setFooterPhone(e.target.value)}
                  placeholder="+62812xxxxxxxx"
                  className="mt-1 w-full px-4 py-3 rounded-xl border border-outline-variant/30 bg-surface-container-lowest text-body-md text-on-surface focus:border-primary focus:ring-1 focus:ring-primary/30 outline-none transition-all"
                />
              </div>
            </div>
            <label className="flex items-center gap-3 cursor-pointer">
              <input
                type="checkbox"
                checked={footerShowBranding}
                onChange={(e) => setFooterShowBranding(e.target.checked)}
                className="w-5 h-5 rounded border-outline-variant text-primary focus:ring-primary/30"
              />
              <span className="text-body-md text-on-surface">Tampilkan &quot;Powered by Midsite&quot;</span>
            </label>
          </div>
        </div>

        {/* Save Button */}
        <button
          type="button"
          onClick={handleSave}
          disabled={isPending}
          className="w-full bg-primary text-on-primary text-body-md font-semibold py-3.5 rounded-full hover:bg-primary-container transition-all shadow-card flex items-center justify-center gap-2 disabled:opacity-50"
        >
          <span className="material-symbols-outlined text-[18px]">
            {isPending ? "progress_activity" : "save"}
          </span>
          {isPending ? "Menyimpan..." : "Simpan Konten"}
        </button>

        {saved && (
          <p className="text-body-md text-tertiary text-center flex items-center justify-center gap-1">
            <span className="material-symbols-outlined text-[16px]">check_circle</span>
            Konten tersimpan! Storefront akan update setelah halaman dibuka ulang.
          </p>
        )}

        {error && (
          <p className="text-body-md text-error text-center flex items-center justify-center gap-1">
            <span className="material-symbols-outlined text-[16px]">error</span>
            {error}
          </p>
        )}
      </div>

      {/* Live Preview panel */}
      <div className="lg:col-span-2">
        <div className="bg-surface-container-lowest rounded-2xl border border-outline-variant/20 shadow-card overflow-hidden sticky top-24">
          {/* Browser frame */}
          <div className="h-10 bg-surface-container flex items-center px-4 gap-2 border-b border-outline-variant/30">
            <div className="w-3 h-3 rounded-full bg-error/60" />
            <div className="w-3 h-3 rounded-full bg-secondary/60" />
            <div className="w-3 h-3 rounded-full bg-tertiary/60" />
            <div className="flex-1 mx-4">
              <div className="bg-surface-container-high rounded-md px-3 py-1 text-label-sm font-label text-on-surface-variant text-center">
                Preview - Konten Storefront
              </div>
            </div>
          </div>

          {/* Preview content */}
          <div className="bg-white">
            {/* Navbar preview */}
            <div className="h-14 border-b flex items-center justify-between px-6" style={{ borderColor: "#00535b20" }}>
              <span className="text-lg font-bold" style={{ color: "#00535b" }}>
                {navLogoText || tenantName}
              </span>
              <div className="flex items-center gap-4 text-sm" style={{ color: "#00535b90" }}>
                {navShowShop && <span>Shop</span>}
                {navShowFaq && <span>FAQ</span>}
                {navShowTrack && <span>Lacak</span>}
              </div>
            </div>

            {/* Hero preview */}
            <div
              className="relative overflow-hidden px-8 py-12 text-center"
              style={{ background: "linear-gradient(to bottom, #00535b10, #ffffff)" }}
            >
              {heroImageUrl && (
                <>
                  <img src={heroImageUrl} alt="" className="absolute inset-0 h-full w-full object-cover opacity-25" />
                  <div className="absolute inset-0 bg-white/60" />
                </>
              )}
              <div className="relative z-10">
              <h1 className="text-2xl font-bold mb-2" style={{ color: "#00535b" }}>
                {heroHeadline || "Headline toko Anda"}
              </h1>
              <p className="text-base text-gray-600 mb-6 max-w-md mx-auto">
                {heroSubtitle || "Subtitle deskripsi singkat"}
              </p>
              {heroButtonText && (
                <span className="inline-block px-6 py-2.5 text-white text-sm font-medium rounded-full" style={{ backgroundColor: "#00535b" }}>
                  {heroButtonText}
                </span>
              )}
              </div>
            </div>

            {/* Product grid placeholder */}
            <div className="px-8 py-6 border-t" style={{ borderColor: "#00535b10" }}>
              <div className="grid grid-cols-3 gap-4">
                {[1, 2, 3].map((i) => (
                  <div key={i} className="text-center">
                    <div className="aspect-square rounded-xl mb-2" style={{ backgroundColor: "#00535b08", border: "1px solid #00535b15" }} />
                    <div className="h-2 rounded w-3/4 mx-auto mb-1" style={{ backgroundColor: "#00535b25" }} />
                    <div className="h-2 rounded w-1/2 mx-auto" style={{ backgroundColor: "#8e4e14" }} />
                  </div>
                ))}
              </div>
            </div>

            {/* Footer preview */}
            <div className="px-8 py-6 text-white" style={{ backgroundColor: "#1a2b2d" }}>
              <div className="flex items-start justify-between gap-6">
                <div className="flex-1">
                  <p className="font-bold text-sm mb-1">{navLogoText || tenantName}</p>
                  <p className="text-xs text-gray-400 leading-relaxed">
                    {footerDesc || "Deskripsi toko akan muncul di sini"}
                  </p>
                </div>
                <div className="text-right text-xs text-gray-400 space-y-1">
                  {footerEmail && <p>{footerEmail}</p>}
                  {footerPhone && <p>{footerPhone}</p>}
                </div>
              </div>
              {footerShowBranding && (
                <p className="text-[10px] text-gray-500 mt-4 text-center border-t border-gray-700 pt-3">
                  Powered by Midsite
                </p>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
