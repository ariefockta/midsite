"use client";

import { useState, useTransition } from "react";
import Link from "next/link";

/* â”€â”€â”€ Types â”€â”€â”€ */

interface ContentData {
  hero: { headline: string; subtitle: string; buttonText: string; buttonLink: string; imageUrl: string };
  navbar: { logoText: string; showShop: boolean; showFaq: boolean; showTrack: boolean };
  featured: { enabled: boolean; title: string; subtitle: string; limit: number };
  footer: { description: string; email: string; phone: string; showBranding: boolean };
}

interface Props {
  tenantId: string;
  tenantName: string;
  subdomain: string;
  currentTemplate: string;
  currentPrimaryColor: string;
  currentSecondaryColor: string;
  initialContent: ContentData;
  canMultiTemplate: boolean;
  canWhiteLabel: boolean;
  planId?: string;
  saveThemeAction: (fd: FormData) => Promise<{ ok: boolean; error?: string }>;
  saveContentAction: (fd: FormData) => Promise<{ ok: boolean; error?: string }>;
}

/* â”€â”€â”€ Constants â”€â”€â”€ */

const TEMPLATES = [
  { id: "lentera", name: "Starter", desc: "Bersih & minimalis" },
  { id: "nusantara", name: "Katalog", desc: "Grid produk menonjol" },
  { id: "kopi", name: "Boutique", desc: "Elegan & hangat" },
  { id: "tekno", name: "Modern", desc: "Tajam & profesional" },
  { id: "alam", name: "Organic", desc: "Natural & lembut" },
];

const COLOR_PRESETS = [
  { name: "Teal", primary: "#00535b", secondary: "#8e4e14" },
  { name: "Indigo", primary: "#1a237e", secondary: "#ff6f00" },
  { name: "Forest", primary: "#1b5e20", secondary: "#bf360c" },
  { name: "Rose", primary: "#880e4f", secondary: "#4a148c" },
  { name: "Ocean", primary: "#01579b", secondary: "#e65100" },
];

type SidebarTab = "sections" | "theme" | "pages";
type DeviceMode = "desktop" | "mobile";

/* â”€â”€â”€ Main Component â”€â”€â”€ */

export default function StudioEditor({
  tenantId,
  tenantName,
  subdomain,
  currentTemplate,
  currentPrimaryColor,
  currentSecondaryColor,
  initialContent,
  canMultiTemplate,
  canWhiteLabel,
  planId,
  saveThemeAction,
  saveContentAction,
}: Props) {
  // Theme state
  const [template, setTemplate] = useState(currentTemplate);
  const [primaryColor, setPrimaryColor] = useState(currentPrimaryColor);
  const [secondaryColor, setSecondaryColor] = useState(currentSecondaryColor);

  // Content state
  const [heroHeadline, setHeroHeadline] = useState(initialContent.hero.headline);
  const [heroSubtitle, setHeroSubtitle] = useState(initialContent.hero.subtitle);
  const [heroButtonText, setHeroButtonText] = useState(initialContent.hero.buttonText);
  const [heroButtonLink, setHeroButtonLink] = useState(initialContent.hero.buttonLink);
  const [heroImageUrl, setHeroImageUrl] = useState(initialContent.hero.imageUrl);
  const [navLogoText, setNavLogoText] = useState(initialContent.navbar.logoText);
  const [navShowShop, setNavShowShop] = useState(initialContent.navbar.showShop);
  const [navShowFaq, setNavShowFaq] = useState(initialContent.navbar.showFaq);
  const [navShowTrack, setNavShowTrack] = useState(initialContent.navbar.showTrack);
  const [featuredEnabled, setFeaturedEnabled] = useState(initialContent.featured.enabled);
  const [featuredTitle, setFeaturedTitle] = useState(initialContent.featured.title);
  const [featuredSubtitle, setFeaturedSubtitle] = useState(initialContent.featured.subtitle);
  const [featuredLimit, setFeaturedLimit] = useState(String(initialContent.featured.limit));
  const [footerDesc, setFooterDesc] = useState(initialContent.footer.description);
  const [footerEmail, setFooterEmail] = useState(initialContent.footer.email);
  const [footerPhone, setFooterPhone] = useState(initialContent.footer.phone);
  const [footerShowBranding, setFooterShowBranding] = useState(initialContent.footer.showBranding);

  // UI state
  const [sidebarTab, setSidebarTab] = useState<SidebarTab>("sections");
  const [deviceMode, setDeviceMode] = useState<DeviceMode>("desktop");
  const [expandedSection, setExpandedSection] = useState<string | null>("hero");
  const [isPending, startTransition] = useTransition();
  const [isUploadingHero, setIsUploadingHero] = useState(false);
  const [isUploadingLogo, setIsUploadingLogo] = useState(false);
  const [logoUrl, setLogoUrl] = useState("");
  const [saved, setSaved] = useState(false);

  function toggleSection(section: string) {
    setExpandedSection(expandedSection === section ? null : section);
  }

  function handleSaveDraft() {
    // Save both theme and content
    setSaved(false);
    startTransition(async () => {
      const themeFd = new FormData();
      themeFd.set("tenant_id", tenantId);
      themeFd.set("template", template);
      themeFd.set("primary_color", primaryColor);
      themeFd.set("secondary_color", secondaryColor);

      const contentFd = new FormData();
      contentFd.set("tenant_id", tenantId);
      contentFd.set("hero_headline", heroHeadline);
      contentFd.set("hero_subtitle", heroSubtitle);
      contentFd.set("hero_button_text", heroButtonText);
      contentFd.set("hero_button_link", heroButtonLink);
      contentFd.set("hero_image_url", heroImageUrl);
      contentFd.set("navbar_logo_text", navLogoText);
      contentFd.set("logo_url", logoUrl);
      if (navShowShop) contentFd.set("navbar_show_shop", "on");
      if (navShowFaq) contentFd.set("navbar_show_faq", "on");
      if (navShowTrack) contentFd.set("navbar_show_track", "on");
      if (featuredEnabled) contentFd.set("featured_enabled", "on");
      contentFd.set("featured_title", featuredTitle);
      contentFd.set("featured_subtitle", featuredSubtitle);
      contentFd.set("featured_limit", featuredLimit);
      contentFd.set("footer_description", footerDesc);
      contentFd.set("footer_email", footerEmail);
      contentFd.set("footer_phone", footerPhone);
      if (footerShowBranding) contentFd.set("footer_show_branding", "on");

      const themeResult = await saveThemeAction(themeFd);
      if (!themeResult.ok) {
        window.alert(themeResult.error ?? "Gagal menyimpan theme");
        return;
      }
      const contentResult = await saveContentAction(contentFd);
      if (!contentResult.ok) {
        window.alert(contentResult.error ?? "Gagal menyimpan konten");
        return;
      }
      setSaved(true);
    });
  }

  function handlePublish() {
    handleSaveDraft();
  }

  async function handleHeroImageUpload(file: File | null) {
    if (!file) return;
    setIsUploadingHero(true);
    try {
      const fd = new FormData();
      fd.set("file", file);
      const res = await fetch("/api/upload", { method: "POST", body: fd });
      const data = await res.json() as { absoluteUrl?: string; url?: string; error?: string };
      if (!res.ok) throw new Error(data.error ?? "Upload gagal");
      setHeroImageUrl(data.absoluteUrl ?? data.url ?? "");
    } catch (error) {
      window.alert(error instanceof Error ? error.message : "Upload gambar gagal");
    } finally {
      setIsUploadingHero(false);
    }
  }

  async function handleLogoUpload(file: File | null) {
    if (!file) return;
    setIsUploadingLogo(true);
    try {
      const fd = new FormData();
      fd.set("file", file);
      const res = await fetch("/api/upload", { method: "POST", body: fd });
      const data = await res.json() as { absoluteUrl?: string; url?: string; error?: string };
      if (!res.ok) throw new Error(data.error ?? "Upload gagal");
      setLogoUrl(data.absoluteUrl ?? data.url ?? "");
    } catch (error) {
      window.alert(error instanceof Error ? error.message : "Upload logo gagal");
    } finally {
      setIsUploadingLogo(false);
    }
  }

  return (
    <div className="min-h-[calc(100vh-7rem)] lg:h-[calc(100vh-7rem)] flex bg-surface overflow-hidden rounded-2xl border border-outline-variant/20 shadow-card">
      <div className="min-w-0 flex-1 flex flex-col bg-surface overflow-hidden">
      {/* â”€â”€â”€ Top Bar â”€â”€â”€ */}
      <header className="min-h-14 border-b border-outline-variant/20 bg-surface-container-lowest flex items-center justify-between gap-2 px-3 md:px-4 py-2 shrink-0 z-10">
        <div className="hidden sm:flex items-center gap-4">
          <img src="/images/logo.png" alt="Midsite" className="h-7 mix-blend-multiply" />
          <span className="text-label-sm text-on-surface-variant">Studio</span>
        </div>

        <div className="flex items-center gap-1 md:gap-2 w-full sm:w-auto overflow-x-auto">
          {/* Device toggle */}
          <div className="flex items-center bg-surface-container rounded-lg p-0.5">
            <button
              type="button"
              onClick={() => setDeviceMode("desktop")}
              className={`p-1.5 rounded-md transition-colors ${deviceMode === "desktop" ? "bg-surface-container-lowest shadow-sm text-primary" : "text-on-surface-variant hover:text-on-surface"}`}
              title="Desktop"
            >
              <span className="material-symbols-outlined text-[20px]">desktop_windows</span>
            </button>
            <button
              type="button"
              onClick={() => setDeviceMode("mobile")}
              className={`p-1.5 rounded-md transition-colors ${deviceMode === "mobile" ? "bg-surface-container-lowest shadow-sm text-primary" : "text-on-surface-variant hover:text-on-surface"}`}
              title="Mobile"
            >
              <span className="material-symbols-outlined text-[20px]">smartphone</span>
            </button>
          </div>

          <div className="w-px h-6 bg-outline-variant/30 mx-1 md:mx-2 shrink-0" />

          {/* Preview */}
          <a
            href={`http://${subdomain}.localhost:3000`}
            target="_blank"
            rel="noreferrer"
            className="inline-flex items-center gap-1.5 px-2 md:px-3 py-1.5 rounded-lg text-body-sm text-on-surface-variant hover:bg-surface-container transition-colors shrink-0"
          >
            <span className="material-symbols-outlined text-[16px]">open_in_new</span>
            <span className="hidden sm:inline">Preview</span>
          </a>

          {/* Save Draft */}
          <button
            type="button"
            onClick={handleSaveDraft}
            disabled={isPending}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-full border border-outline-variant text-body-md font-semibold text-on-surface hover:bg-surface-container transition-colors disabled:opacity-50 shrink-0"
          >
            <span className="material-symbols-outlined text-[16px]">{isPending ? "progress_activity" : "save"}</span>
            <span className="hidden sm:inline">Save Draft</span>
          </button>

          {/* Publish */}
          <button
            type="button"
            onClick={handlePublish}
            disabled={isPending}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-full bg-primary text-on-primary text-body-md font-semibold hover:bg-primary/90 transition-colors disabled:opacity-50 shrink-0"
          >
            <span className="material-symbols-outlined text-[16px]">publish</span>
            <span className="hidden sm:inline">Publish</span>
          </button>
        </div>
      </header>

      {/* Saved toast */}
      {saved && (
        <div className="absolute top-16 left-1/2 -translate-x-1/2 z-50 bg-tertiary-container text-on-tertiary-container px-4 py-2 rounded-lg text-body-sm font-medium flex items-center gap-2 shadow-lg animate-in fade-in">
          <span className="material-symbols-outlined text-[16px]">check_circle</span>
          Tersimpan!
        </div>
      )}

      {/* â”€â”€â”€ Main Area â”€â”€â”€ */}
      <div className="flex-1 flex flex-col lg:flex-row overflow-y-auto lg:overflow-hidden min-h-0">
        {/* â”€â”€â”€ Left Sidebar â”€â”€â”€ */}
        <aside className="w-full lg:w-[280px] max-h-[46vh] lg:max-h-none border-b lg:border-b-0 lg:border-r border-outline-variant/20 bg-surface-container-lowest flex flex-col shrink-0">
          {/* Tabs */}
          <div className="flex border-b border-outline-variant/20">
            {(["sections", "theme", "pages"] as SidebarTab[]).map((tab) => (
              <button
                key={tab}
                type="button"
                onClick={() => setSidebarTab(tab)}
                className={`flex-1 py-3 text-label-sm font-label font-medium transition-colors ${
                  sidebarTab === tab
                    ? "text-primary border-b-2 border-primary"
                    : "text-on-surface-variant hover:text-on-surface"
                }`}
              >
                {tab === "sections" ? "Sections" : tab === "theme" ? "Theme" : "Pages"}
              </button>
            ))}
          </div>

          {/* Tab Content */}
          <div className="flex-1 overflow-y-auto p-3 space-y-1">
            {sidebarTab === "sections" && (
              <>
                {/* Header/Navbar Section */}
                <SectionAccordion
                  title="Header"
                  icon="menu"
                  expanded={expandedSection === "header"}
                  onToggle={() => toggleSection("header")}
                >
                  <div className="space-y-3">
                    <FieldInput label="Teks Logo" value={navLogoText} onChange={setNavLogoText} placeholder={tenantName} />
                    <div className="space-y-1">
                      <label className="text-label-sm font-label text-on-surface-variant">Logo (opsional)</label>
                      {logoUrl ? (
                        <div className="flex items-center gap-3">
                          <img src={logoUrl} alt="Logo" className="h-10 w-10 rounded-lg object-contain border border-outline-variant/30" />
                          <button type="button" onClick={() => setLogoUrl("")} className="text-error text-label-sm hover:underline">Hapus</button>
                        </div>
                      ) : (
                        <label className="flex cursor-pointer items-center gap-2 rounded-lg border border-dashed border-outline-variant/60 bg-surface-container-lowest px-3 py-2.5 text-center hover:border-primary">
                          <span className="material-symbols-outlined text-primary text-[18px]">add_photo_alternate</span>
                          <span className="text-body-sm text-on-surface">{isUploadingLogo ? "Mengunggah..." : "Upload logo"}</span>
                          <input type="file" accept="image/jpeg,image/png,image/webp" className="sr-only" disabled={isUploadingLogo} onChange={(e) => handleLogoUpload(e.target.files?.[0] ?? null)} />
                        </label>
                      )}
                    </div>
                  </div>
                </SectionAccordion>

                {/* Hero Section */}
                <SectionAccordion
                  title="Hero Section"
                  icon="view_carousel"
                  expanded={expandedSection === "hero"}
                  onToggle={() => toggleSection("hero")}
                >
                  <div className="space-y-3">
                    <FieldInput label="Headline" value={heroHeadline} onChange={setHeroHeadline} placeholder="Selamat Datang" />
                    <FieldTextarea label="Subtitle" value={heroSubtitle} onChange={setHeroSubtitle} placeholder="Deskripsi singkat" />
                    <FieldInput label="Teks Tombol" value={heroButtonText} onChange={setHeroButtonText} placeholder="Belanja Sekarang" />
                    <FieldInput label="Link Tombol" value={heroButtonLink} onChange={setHeroButtonLink} placeholder="/shop" />
                    <HeroImageField
                      imageUrl={heroImageUrl}
                      isUploading={isUploadingHero}
                      onUpload={handleHeroImageUpload}
                      onClear={() => setHeroImageUrl("")}
                    />
                  </div>
                </SectionAccordion>

                {/* Featured Products */}
                <SectionAccordion
                  title="Featured Products"
                  icon="grid_view"
                  expanded={expandedSection === "products"}
                  onToggle={() => toggleSection("products")}
                >
                  <div className="space-y-3">
                    <FieldCheckbox label="Tampilkan section produk" checked={featuredEnabled} onChange={setFeaturedEnabled} />
                    <FieldInput label="Judul" value={featuredTitle} onChange={setFeaturedTitle} placeholder="Produk Pilihan" />
                    <FieldTextarea label="Subtitle" value={featuredSubtitle} onChange={setFeaturedSubtitle} placeholder="Produk unggulan dari katalog Anda" />
                    <FieldSelect label="Jumlah produk" value={featuredLimit} onChange={setFeaturedLimit} options={["3", "4", "6", "8"]} />
                    <p className="text-label-sm text-on-surface-variant">
                      Produk tetap diambil otomatis dari katalog terbaru supaya setup cepat.
                    </p>
                  </div>
                </SectionAccordion>

                {/* Footer Section */}
                <SectionAccordion
                  title="Footer"
                  icon="bottom_navigation"
                  expanded={expandedSection === "footer"}
                  onToggle={() => toggleSection("footer")}
                >
                  <div className="space-y-3">
                    <FieldTextarea label="Deskripsi" value={footerDesc} onChange={setFooterDesc} placeholder="Deskripsi toko" />
                    <FieldInput label="Email" value={footerEmail} onChange={setFooterEmail} placeholder="support@toko.com" />
                    <FieldInput label="Telepon" value={footerPhone} onChange={setFooterPhone} placeholder="+62812xxx" />
                    <FieldCheckbox label="Tampilkan 'Powered by Midsite'" checked={footerShowBranding} onChange={canWhiteLabel ? setFooterShowBranding : undefined} disabled={!canWhiteLabel} />
                  </div>
                </SectionAccordion>
              </>
            )}

            {sidebarTab === "theme" && (
              <div className="space-y-5 pt-2">
                {/* Template picker */}
                <div>
                  <p className="text-label-sm font-label text-on-surface-variant mb-2">Template</p>
                  {!canMultiTemplate && (
                    <div className="mb-3 p-2 rounded-lg bg-secondary-container/10 border border-secondary/20">
                      <p className="text-label-sm text-on-surface-variant">
                        <span className="material-symbols-outlined text-[14px] align-middle mr-1">lock</span>
                        1 template saja. <a href="/billing" className="text-primary font-semibold hover:underline">Upgrade</a>
                      </p>
                    </div>
                  )}
                  <div className="space-y-1.5">
                    {TEMPLATES.map((t) => {
                      const isLocked = !canMultiTemplate && t.id !== "lentera";
                      return (
                        <label
                          key={t.id}
                          className={`flex items-center gap-2.5 p-2.5 rounded-lg border transition-all text-body-sm ${
                            isLocked
                              ? "border-outline-variant/20 opacity-50 cursor-not-allowed"
                              : template === t.id
                                ? "border-primary bg-primary-container/5 cursor-pointer"
                                : "border-outline-variant/30 hover:border-primary/50 cursor-pointer"
                          }`}
                        >
                          <input
                            type="radio"
                            name="template"
                            value={t.id}
                            checked={template === t.id}
                            onChange={() => { if (!isLocked) setTemplate(t.id); }}
                            disabled={isLocked}
                            className="w-3.5 h-3.5 text-primary"
                          />
                          <div className="flex-1 min-w-0">
                            <p className="font-medium text-on-surface truncate">{t.name}</p>
                            <p className="text-label-sm text-on-surface-variant truncate">{t.desc}</p>
                          </div>
                        </label>
                      );
                    })}
                  </div>
                </div>

                {/* Color presets */}
                <div>
                  <p className="text-label-sm font-label text-on-surface-variant mb-2">Warna</p>
                  <div className="flex flex-wrap gap-2 mb-3">
                    {COLOR_PRESETS.map((c) => (
                      <button
                        key={c.name}
                        type="button"
                        onClick={() => { setPrimaryColor(c.primary); setSecondaryColor(c.secondary); }}
                        className={`w-8 h-8 rounded-full border-2 transition-all hover:scale-110 ${
                          primaryColor === c.primary ? "border-primary ring-2 ring-primary/30" : "border-outline-variant"
                        }`}
                        style={{ backgroundColor: c.primary }}
                        title={c.name}
                      />
                    ))}
                  </div>
                  <div className="grid grid-cols-2 gap-3">
                    <div>
                      <label className="text-label-sm font-label text-on-surface-variant">Primary</label>
                      <div className="flex items-center gap-2 mt-1">
                        <input type="color" value={primaryColor} onChange={(e) => setPrimaryColor(e.target.value)} className="w-7 h-7 rounded cursor-pointer" />
                        <span className="text-label-sm font-mono text-on-surface-variant">{primaryColor}</span>
                      </div>
                    </div>
                    <div>
                      <label className="text-label-sm font-label text-on-surface-variant">Secondary</label>
                      <div className="flex items-center gap-2 mt-1">
                        <input type="color" value={secondaryColor} onChange={(e) => setSecondaryColor(e.target.value)} className="w-7 h-7 rounded cursor-pointer" />
                        <span className="text-label-sm font-mono text-on-surface-variant">{secondaryColor}</span>
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            )}

            {sidebarTab === "pages" && (
              <div className="space-y-4 pt-2">
                <p className="text-label-sm font-label text-on-surface-variant uppercase tracking-wider">Halaman</p>
                <div className="space-y-3">
                  <label className="flex items-center gap-3 px-3 py-2.5 rounded-lg hover:bg-surface-container transition-colors cursor-pointer">
                    <input type="checkbox" checked={navShowShop} onChange={(e) => setNavShowShop(e.target.checked)} className="w-5 h-5 rounded accent-primary" />
                    <span className="text-body-md text-on-surface">Shop</span>
                  </label>
                  <label className="flex items-center gap-3 px-3 py-2.5 rounded-lg hover:bg-surface-container transition-colors cursor-pointer">
                    <input type="checkbox" checked={navShowFaq} onChange={(e) => setNavShowFaq(e.target.checked)} className="w-5 h-5 rounded accent-primary" />
                    <span className="text-body-md text-on-surface">FAQ</span>
                  </label>
                  <label className={`flex items-center gap-3 px-3 py-2.5 rounded-lg transition-colors ${planId === "starter" ? "opacity-50 cursor-not-allowed" : "hover:bg-surface-container cursor-pointer"}`}>
                    <input type="checkbox" checked={navShowTrack} onChange={(e) => setNavShowTrack(e.target.checked)} disabled={planId === "starter"} className="w-5 h-5 rounded accent-primary" />
                    <span className="text-body-md text-on-surface">Lacak Pesanan</span>
                    {planId === "starter" && <span className="text-label-sm text-on-surface-variant">(Pro+)</span>}
                  </label>
                </div>
                <p className="text-label-sm text-on-surface-variant mt-2">Centang untuk menampilkan halaman di navbar storefront.</p>
              </div>
            )}
          </div>
        </aside>

        {/* â”€â”€â”€ Canvas / Preview â”€â”€â”€ */}
        <main className="flex-1 min-h-[520px] lg:min-h-0 bg-surface-container flex items-start justify-center p-2 sm:p-4 lg:p-5 overflow-auto">
          <div
            className={`bg-surface-container-lowest rounded-xl border border-outline-variant/20 shadow-lg overflow-hidden transition-all ${
              deviceMode === "mobile" ? "w-[375px] max-w-full" : "w-full max-w-[1040px]"
            }`}
          >
            {/* Browser frame */}
            <div className="h-9 bg-surface-container flex items-center px-3 gap-2 border-b border-outline-variant/30">
              <div className="w-2.5 h-2.5 rounded-full bg-error/60" />
              <div className="w-2.5 h-2.5 rounded-full bg-secondary/60" />
              <div className="w-2.5 h-2.5 rounded-full bg-tertiary/60" />
              <div className="flex-1 mx-3">
                <div className="bg-surface-container-high rounded-md px-2 py-0.5 text-label-sm font-label text-on-surface-variant text-center">
                  {subdomain}.midsite.id
                </div>
              </div>
            </div>

            <div className="max-h-[70vh] lg:max-h-[calc(100vh-138px)] overflow-y-auto overscroll-contain">
              <StorefrontPreview
                template={template}
                tenantName={tenantName}
                logoText={navLogoText}
                headline={heroHeadline}
                subtitle={heroSubtitle}
                buttonText={heroButtonText}
                heroImageUrl={heroImageUrl}
                showShop={navShowShop}
                showFaq={navShowFaq}
                showTrack={navShowTrack}
                featuredEnabled={featuredEnabled}
                featuredTitle={featuredTitle}
                featuredSubtitle={featuredSubtitle}
                featuredLimit={Number(featuredLimit) || 3}
                footerDesc={footerDesc}
                footerEmail={footerEmail}
                footerPhone={footerPhone}
                footerShowBranding={footerShowBranding}
                primary={primaryColor}
                secondary={secondaryColor}
                deviceMode={deviceMode}
              />
            </div>
          </div>
        </main>
      </div>
      </div>
    </div>
  );
}

/* â”€â”€â”€ Sub Components â”€â”€â”€ */

function EditorMiniRail() {
  const items = [
    { href: "/", icon: "dashboard", label: "Dashboard" },
    { href: "/products", icon: "inventory_2", label: "Produk" },
    { href: "/orders", icon: "shopping_cart", label: "Pesanan" },
    { href: "/staff", icon: "group", label: "Staff" },
    { href: "/vouchers", icon: "sell", label: "Voucher" },
    { href: "/editor", icon: "palette", label: "Storefront" },
    { href: "/analytics", icon: "analytics", label: "Analitik" },
    { href: "/billing", icon: "credit_card", label: "Tagihan" },
  ];

  return (
    <nav className="hidden lg:flex w-[64px] shrink-0 flex-col items-center border-r border-outline-variant/40 bg-surface-container-low py-4">
      <button type="button" className="mb-5 flex h-8 w-8 items-center justify-center rounded-lg text-on-surface hover:bg-surface-container-highest" title="Menu">
        <span className="material-symbols-outlined text-[22px]">menu</span>
      </button>
      <div className="flex flex-1 flex-col gap-1.5">
        {items.map((item) => {
          const active = item.href === "/editor";
          return (
            <Link
              key={item.href}
              href={item.href as never}
              title={item.label}
              className={`flex h-10 w-10 items-center justify-center rounded-lg transition-colors ${
                active
                  ? "bg-primary-container/40 text-primary"
                  : "text-on-surface hover:bg-surface-container-highest hover:text-primary"
              }`}
            >
              <span className="material-symbols-outlined text-[20px]" style={active ? { fontVariationSettings: "'FILL' 1" } : undefined}>
                {item.icon}
              </span>
            </Link>
          );
        })}
      </div>
      <Link href="/" className="flex h-10 w-10 items-center justify-center rounded-lg text-on-surface hover:bg-surface-container-highest hover:text-primary" title="Exit editor">
        <span className="material-symbols-outlined text-[20px]">logout</span>
      </Link>
    </nav>
  );
}

function SectionAccordion({
  title,
  icon,
  expanded,
  onToggle,
  children,
}: {
  title: string;
  icon: string;
  expanded: boolean;
  onToggle: () => void;
  children: React.ReactNode;
}) {
  return (
    <div className="rounded-lg border border-outline-variant/20 overflow-hidden">
      <button
        type="button"
        onClick={onToggle}
        className="w-full flex items-center gap-2 px-3 py-2.5 text-body-sm font-medium text-on-surface hover:bg-surface-container/50 transition-colors"
      >
        <span className="material-symbols-outlined text-[16px] text-primary">{icon}</span>
        <span className="flex-1 text-left">{title}</span>
        <span className="material-symbols-outlined text-[16px] text-on-surface-variant transition-transform" style={{ transform: expanded ? "rotate(180deg)" : "rotate(0deg)" }}>
          expand_more
        </span>
      </button>
      {expanded && (
        <div className="px-3 pb-3 pt-1 border-t border-outline-variant/10">
          {children}
        </div>
      )}
    </div>
  );
}

function FieldInput({
  label,
  value,
  onChange,
  placeholder,
}: {
  label: string;
  value: string;
  onChange: (v: string) => void;
  placeholder?: string;
}) {
  return (
    <div>
      <label className="text-label-sm font-label text-on-surface-variant">{label}</label>
      <input
        type="text"
        value={value}
        onChange={(e) => onChange(e.target.value)}
        placeholder={placeholder}
        className="mt-1 w-full px-3 py-2 rounded-lg border border-outline-variant/30 bg-surface-container-lowest text-body-sm text-on-surface focus:border-primary focus:ring-1 focus:ring-primary/30 outline-none transition-all"
      />
    </div>
  );
}

function FieldTextarea({
  label,
  value,
  onChange,
  placeholder,
}: {
  label: string;
  value: string;
  onChange: (v: string) => void;
  placeholder?: string;
}) {
  return (
    <div>
      <label className="text-label-sm font-label text-on-surface-variant">{label}</label>
      <textarea
        rows={2}
        value={value}
        onChange={(e) => onChange(e.target.value)}
        placeholder={placeholder}
        className="mt-1 w-full px-3 py-2 rounded-lg border border-outline-variant/30 bg-surface-container-lowest text-body-sm text-on-surface focus:border-primary focus:ring-1 focus:ring-primary/30 outline-none transition-all resize-none"
      />
    </div>
  );
}

function HeroImageField({
  imageUrl,
  isUploading,
  onUpload,
  onClear,
}: {
  imageUrl: string;
  isUploading: boolean;
  onUpload: (file: File | null) => void;
  onClear: () => void;
}) {
  return (
    <div>
      <label className="text-label-sm font-label text-on-surface-variant">Gambar Hero</label>
      {imageUrl ? (
        <div className="mt-1 overflow-hidden rounded-lg border border-outline-variant/30 bg-surface-container-lowest">
          <img src={imageUrl} alt="Gambar hero" className="h-28 w-full object-cover" />
          <div className="flex items-center justify-between gap-2 p-2">
            <span className="truncate text-label-sm text-on-surface-variant">Gambar headline aktif</span>
            <button
              type="button"
              onClick={onClear}
              className="rounded-full px-2 py-1 text-label-sm text-error hover:bg-error-container/20"
            >
              Hapus
            </button>
          </div>
        </div>
      ) : (
        <label className="mt-1 flex cursor-pointer flex-col items-center justify-center gap-2 rounded-lg border border-dashed border-outline-variant/60 bg-surface-container-lowest px-3 py-5 text-center hover:border-primary hover:bg-primary-container/5">
          <span className="material-symbols-outlined text-primary">add_photo_alternate</span>
          <span className="text-body-sm text-on-surface">{isUploading ? "Mengunggah..." : "Upload gambar"}</span>
          <span className="text-label-sm text-on-surface-variant">JPG, PNG, atau WEBP. Maks. 5MB.</span>
          <input
            type="file"
            accept="image/jpeg,image/png,image/webp"
            className="sr-only"
            disabled={isUploading}
            onChange={(e) => onUpload(e.target.files?.[0] ?? null)}
          />
        </label>
      )}
    </div>
  );
}

function FieldSelect({
  label,
  value,
  onChange,
  options,
}: {
  label: string;
  value: string;
  onChange: (v: string) => void;
  options: string[];
}) {
  return (
    <div>
      <label className="text-label-sm font-label text-on-surface-variant">{label}</label>
      <select
        value={value}
        onChange={(e) => onChange(e.target.value)}
        className="mt-1 w-full px-3 py-2 rounded-lg border border-outline-variant/30 bg-surface-container-lowest text-body-sm text-on-surface focus:border-primary focus:ring-1 focus:ring-primary/30 outline-none transition-all"
      >
        {options.map((option) => (
          <option key={option} value={option}>
            {option}
          </option>
        ))}
      </select>
    </div>
  );
}

function FieldCheckbox({
  label,
  checked,
  onChange,
  disabled,
}: {
  label: string;
  checked: boolean;
  onChange?: (v: boolean) => void;
  disabled?: boolean;
}) {
  return (
    <label className={`flex items-center gap-2 ${disabled ? "opacity-50 cursor-not-allowed" : "cursor-pointer"}`}>
      <input
        type="checkbox"
        checked={checked}
        onChange={(e) => onChange?.(e.target.checked)}
        disabled={disabled}
        className="w-4 h-4 rounded border-outline-variant text-primary focus:ring-primary/30 disabled:opacity-50"
      />
      <span className="text-body-sm text-on-surface">{label}</span>
      {disabled && <span className="text-label-sm text-secondary ml-1">(Business)</span>}
    </label>
  );
}

interface PreviewProps {
  template: string;
  tenantName: string;
  logoText: string;
  headline: string;
  subtitle: string;
  buttonText: string;
  heroImageUrl: string;
  showShop: boolean;
  showFaq: boolean;
  showTrack: boolean;
  featuredEnabled: boolean;
  featuredTitle: string;
  featuredSubtitle: string;
  featuredLimit: number;
  footerDesc: string;
  footerEmail: string;
  footerPhone: string;
  footerShowBranding: boolean;
  primary: string;
  secondary: string;
  deviceMode: DeviceMode;
}

function StorefrontPreview(props: PreviewProps) {
  switch (props.template) {
    case "nusantara":
      return <KatalogPreview {...props} />;
    case "kopi":
      return <BoutiquePreview {...props} />;
    case "tekno":
      return <ModernPreview {...props} />;
    case "alam":
      return <OrganicPreview {...props} />;
    case "lentera":
    default:
      return <StarterPreview {...props} />;
  }
}

function PreviewNav({
  logo,
  primary,
  showShop,
  showFaq,
  showTrack,
  dark = false,
  mobile = false,
}: {
  logo: string;
  primary: string;
  showShop: boolean;
  showFaq: boolean;
  showTrack: boolean;
  dark?: boolean;
  mobile?: boolean;
}) {
  return (
    <div className={`min-h-12 flex items-center px-5 gap-5 border-b ${dark ? "border-white/10" : "border-black/5"} ${mobile ? "py-2" : ""}`}>
      <span className="text-sm font-bold tracking-wide shrink-0" style={{ color: dark ? "#ffffff" : primary }}>
        {logo}
      </span>
      <div className={`flex items-center gap-3 text-[10px] ${mobile ? "flex-wrap" : ""} ${dark ? "text-white/70" : "text-gray-600"}`}>
        <span>Home</span>
        {showShop && <span>Shop</span>}
        {showFaq && <span>FAQ</span>}
        {showTrack && <span>Lacak</span>}
      </div>
      <div className="ml-auto flex items-center gap-2 opacity-80">
        <span className="material-symbols-outlined text-[16px]">search</span>
        <span className="material-symbols-outlined text-[16px]">shopping_bag</span>
        {!mobile && <span className="material-symbols-outlined text-[16px]">person</span>}
        {mobile && <span className="material-symbols-outlined text-[18px]">menu</span>}
      </div>
    </div>
  );
}

function PreviewFooter({
  logo,
  desc,
  email,
  phone,
  showBranding,
  bg,
  color = "#ffffff",
}: {
  logo: string;
  desc: string;
  email: string;
  phone: string;
  showBranding: boolean;
  bg: string;
  color?: string;
}) {
  return (
    <div className="px-6 py-5" style={{ backgroundColor: bg, color }}>
      <div className="flex items-start justify-between gap-4">
        <div className="flex-1 min-w-0">
          <p className="font-bold text-xs mb-1">{logo}</p>
          <p className="text-[10px] leading-relaxed opacity-70">
            {desc || "Deskripsi toko akan muncul di sini"}
          </p>
        </div>
        <div className="text-right text-[10px] opacity-70 space-y-0.5">
          {email && <p>{email}</p>}
          {phone && <p>{phone}</p>}
        </div>
      </div>
      {showBranding && (
        <p className="text-[9px] opacity-55 mt-3 text-center border-t border-current/20 pt-2">
          Powered by Midsite
        </p>
      )}
    </div>
  );
}

function ProductSkeleton({
  count,
  primary,
  secondary,
  rounded = "rounded-xl",
  compact = false,
}: {
  count: number;
  primary: string;
  secondary: string;
  rounded?: string;
  compact?: boolean;
}) {
  return (
    <>
      {Array.from({ length: count }).map((_, i) => (
        <div key={i} className={`space-y-1.5 ${compact ? "p-2" : ""}`}>
          <div className={`aspect-square ${rounded}`} style={{ backgroundColor: `${primary}08`, border: `1px solid ${primary}18` }} />
          <div className="h-1.5 rounded-full w-3/4" style={{ backgroundColor: `${primary}25` }} />
          <div className="h-1.5 rounded-full w-1/2" style={{ backgroundColor: secondary }} />
        </div>
      ))}
    </>
  );
}

function FeaturedHeading({
  title,
  subtitle,
  align = "left",
  dark = false,
}: {
  title: string;
  subtitle: string;
  align?: "left" | "center";
  dark?: boolean;
}) {
  return (
    <div className={align === "center" ? "text-center mb-6" : "mb-5"}>
      <h2 className={`text-lg font-bold ${dark ? "text-white" : "text-gray-950"}`}>
        {title || "Produk Pilihan"}
      </h2>
      <p className={`text-xs mt-1 ${dark ? "text-white/60" : "text-gray-500"}`}>
        {subtitle || "Produk unggulan dari katalog Anda."}
      </p>
    </div>
  );
}

function StarterPreview(props: PreviewProps) {
  const logo = props.logoText || props.tenantName;
  const isMobile = props.deviceMode === "mobile";

  return (
    <div className="bg-white text-gray-950">
      <div className="flex min-h-12 items-center gap-5 border-b border-black/5 bg-white px-5">
        <span className="shrink-0 text-sm font-bold tracking-wide" style={{ color: props.primary }}>
          {logo}
        </span>
        {!isMobile && (
          <div className="flex items-center gap-3 text-[10px] text-gray-600">
            <span>Home</span>
            {props.showShop && <span>Shop</span>}
            {props.showFaq && <span>FAQ</span>}
            {props.showTrack && <span>Lacak Pesanan</span>}
          </div>
        )}
        <div className="ml-auto flex items-center gap-2 text-gray-700">
          <span className="material-symbols-outlined text-[16px]">search</span>
          <span className="material-symbols-outlined text-[16px]">shopping_bag</span>
          {!isMobile && <span className="material-symbols-outlined text-[16px]">person</span>}
        </div>
      </div>

      <section className={`${isMobile ? "px-4 py-6" : "px-8 py-8"}`}>
        <div className={`grid overflow-hidden rounded-[28px] border border-black/5 bg-white shadow-sm ${isMobile ? "grid-cols-1" : "grid-cols-[1.05fr_0.95fr]"}`}>
          <div className={`${isMobile ? "order-2 p-6" : "order-1 p-10"} flex flex-col justify-center gap-4`}>
            <h1 className={`${isMobile ? "text-[26px]" : "text-[40px]"} max-w-xl font-bold leading-tight text-gray-950`}>
              {props.headline || "Belanja lebih mudah di toko Anda"}
            </h1>
            <p className="max-w-lg text-sm leading-relaxed text-gray-600">
              {props.subtitle || "Katalog rapi, checkout cepat, dan pengalaman belanja yang bersih untuk pelanggan modern."}
            </p>
            <div className={`flex gap-3 ${isMobile ? "flex-col" : "flex-row"}`}>
              {(props.buttonText || "Belanja Sekarang") && (
                <span className="inline-flex items-center justify-center gap-2 rounded-full px-6 py-3 text-xs font-semibold text-white shadow-sm" style={{ backgroundColor: props.primary }}>
                  {props.buttonText || "Belanja Sekarang"}
                  <span className="material-symbols-outlined text-[17px]">arrow_forward</span>
                </span>
              )}
            </div>
          </div>
          <div className={`relative ${isMobile ? "order-1 min-h-[260px]" : "order-2 min-h-[430px]"} bg-gray-100`} style={{ background: `linear-gradient(135deg, ${props.primary}14, ${props.secondary}10)` }}>
            {props.heroImageUrl ? (
              <img src={props.heroImageUrl} alt="" className="absolute inset-0 h-full w-full object-cover" />
            ) : (
              <div className="absolute inset-6 rounded-[24px] bg-white/45 shadow-sm" />
            )}
          </div>
        </div>
      </section>

      {props.featuredEnabled && (
        <section className="border-t border-black/5 bg-gray-50 px-6 py-7">
          <div className="mb-5 flex items-end justify-between gap-4">
            <FeaturedHeading title={props.featuredTitle} subtitle={props.featuredSubtitle} />
            {!isMobile && <span className="text-xs font-bold" style={{ color: props.primary }}>Lihat semua →</span>}
          </div>
          <div className={`grid gap-4 ${isMobile ? "grid-cols-1" : "grid-cols-3"}`}>
            <ProductSkeleton count={isMobile ? Math.min(props.featuredLimit, 2) : Math.min(props.featuredLimit, 6)} primary={props.primary} secondary={props.secondary} />
          </div>
        </section>
      )}
      <div className="border-t border-black/5 bg-gray-100 px-6 py-5 text-gray-900">
        <div className={`grid gap-6 ${isMobile ? "grid-cols-1" : "grid-cols-3"}`}>
          <div>
            <p className="text-xs font-bold" style={{ color: props.primary }}>{logo}</p>
            <p className="mt-2 text-[10px] leading-relaxed text-gray-600">{props.footerDesc || "Toko online premium dengan sentuhan Nusantara."}</p>
          </div>
          <div className="space-y-1 text-[10px]">
            <p className="mb-2 uppercase tracking-widest text-gray-500">Menu</p>
            <p>Home</p>
            {props.showShop && <p>Shop</p>}
            {props.showFaq && <p>FAQ</p>}
            {props.showTrack && <p>Lacak Pesanan</p>}
          </div>
          <div className="space-y-1 text-[10px] text-gray-600">
            <p className="mb-2 uppercase tracking-widest text-gray-500">Hubungi</p>
            {props.footerEmail && <p>{props.footerEmail}</p>}
            {props.footerPhone && <p>{props.footerPhone}</p>}
          </div>
        </div>
        {props.footerShowBranding && <p className="mt-5 border-t border-black/10 pt-3 text-center text-[9px] text-gray-500">Powered by Midsite</p>}
      </div>
    </div>
  );
}

function KatalogPreview(props: PreviewProps) {
  const logo = props.logoText || props.tenantName;
  const isMobile = props.deviceMode === "mobile";

  return (
    <div style={{ backgroundColor: "#fffdf8" }}>
      <PreviewNav logo={logo} primary={props.primary} showShop={props.showShop} showFaq={props.showFaq} showTrack={props.showTrack} mobile={isMobile} />
      <section className={`${isMobile ? "px-5 py-10" : "px-8 py-14"} text-center text-white`} style={{ backgroundColor: props.primary }}>
        <h1 className={`${isMobile ? "text-2xl" : "text-3xl"} font-bold mb-3`}>
          {props.headline || "Headline toko Anda"}
        </h1>
        <p className="text-sm opacity-80 mb-6">{props.subtitle || "Subtitle deskripsi singkat"}</p>
        {props.buttonText && (
          <span className="inline-block px-5 py-2 text-xs font-semibold rounded-full" style={{ backgroundColor: "#ffffff", color: props.primary }}>
            {props.buttonText}
          </span>
        )}
      </section>
      {props.featuredEnabled && (
        <section className={`${isMobile ? "px-5 py-8" : "px-8 py-10"} grid ${isMobile ? "grid-cols-1 gap-6" : "grid-cols-[160px_1fr] gap-8"} items-start bg-gray-50`}>
          {!isMobile && (
          <div className="space-y-2">
            {Array.from({ length: 4 }).map((_, idx) => (
              <div
                key={idx}
                className="h-8 rounded-sm"
                style={{ backgroundColor: idx === 0 ? props.primary : `${props.primary}0d` }}
              />
            ))}
          </div>
        )}
          <div>
            <div className="flex items-start justify-between gap-4 mb-5">
              <FeaturedHeading title={props.featuredTitle} subtitle={props.featuredSubtitle} />
              {!isMobile && (
                <div className="h-8 w-32 rounded-lg border border-gray-300 bg-white" />
              )}
            </div>
            <div className={`grid gap-3 ${isMobile ? "grid-cols-2" : "grid-cols-2"}`}>
              <ProductSkeleton count={isMobile ? Math.min(props.featuredLimit, 4) : Math.min(props.featuredLimit, 6)} primary={props.primary} secondary={props.secondary} rounded="rounded-sm" />
            </div>
          </div>
        </section>
      )}
      <PreviewFooter logo={logo} desc={props.footerDesc} email={props.footerEmail} phone={props.footerPhone} showBranding={props.footerShowBranding} bg={props.primary} />
    </div>
  );
}

function BoutiquePreview(props: PreviewProps) {
  const logo = props.logoText || props.tenantName;
  const isMobile = props.deviceMode === "mobile";

  return (
    <div style={{ backgroundColor: "#fdf6f0" }}>
      <PreviewNav logo={logo} primary={props.primary} showShop={props.showShop} showFaq={props.showFaq} showTrack={props.showTrack} mobile={isMobile} />
      <section className={`${isMobile ? "px-5 py-8" : "px-8 py-12"} grid ${isMobile ? "grid-cols-1" : "grid-cols-5"} gap-6 items-center`}>
        <div className={`${isMobile ? "" : "col-span-3"} space-y-3`}>
          <div className="h-1.5 w-16 rounded-full" style={{ backgroundColor: props.secondary }} />
          <h1 className={`${isMobile ? "text-2xl" : "text-3xl"} font-bold`} style={{ color: props.primary }}>
            {props.headline || "Headline toko Anda"}
          </h1>
          <p className="text-sm text-gray-600">{props.subtitle || "Subtitle deskripsi singkat"}</p>
          {props.buttonText && (
            <span className="inline-block px-5 py-2 text-white text-xs font-semibold rounded-full" style={{ backgroundColor: props.secondary }}>
              {props.buttonText}
            </span>
          )}
        </div>
        <div className={`${isMobile ? "h-44" : "col-span-2 aspect-square"} overflow-hidden rounded-[28px]`} style={{ backgroundColor: `${props.secondary}18`, border: `1px solid ${props.secondary}28` }}>
          {props.heroImageUrl ? (
            <img src={props.heroImageUrl} alt="" className="h-full w-full object-cover" />
          ) : (
            <div className="flex h-full w-full items-center justify-center">
              <span className="material-symbols-outlined text-[56px]" style={{ color: `${props.secondary}55` }}>coffee</span>
            </div>
          )}
        </div>
      </section>
      {props.featuredEnabled && (
        <section className="px-6 pb-7">
          <FeaturedHeading title={props.featuredTitle} subtitle={props.featuredSubtitle} align="center" />
          <div className={`grid gap-4 ${isMobile ? "grid-cols-1" : "grid-cols-2"}`}>
            <div className="rounded-2xl overflow-hidden bg-white/70 border" style={{ borderColor: `${props.secondary}22` }}>
              <div className="aspect-[4/3]" style={{ backgroundColor: `${props.secondary}12` }} />
              <div className="p-4 space-y-2">
                <div className="h-2 rounded-full w-3/4" style={{ backgroundColor: `${props.primary}30` }} />
                <div className="h-2 rounded-full w-1/2" style={{ backgroundColor: props.secondary }} />
              </div>
            </div>
            <div className="grid gap-3">
              <ProductSkeleton count={Math.min(props.featuredLimit, 3)} primary={props.primary} secondary={props.secondary} rounded="rounded-2xl" compact />
            </div>
          </div>
        </section>
      )}
      <PreviewFooter logo={logo} desc={props.footerDesc} email={props.footerEmail} phone={props.footerPhone} showBranding={props.footerShowBranding} bg="#4a2d1f" />
    </div>
  );
}

function ModernPreview(props: PreviewProps) {
  const logo = props.logoText || props.tenantName;
  const isMobile = props.deviceMode === "mobile";

  return (
    <div className="text-white" style={{ backgroundColor: "#0d1117" }}>
      <PreviewNav logo={logo} primary={props.primary} showShop={props.showShop} showFaq={props.showFaq} showTrack={props.showTrack} dark mobile={isMobile} />
      <section className={`${isMobile ? "px-5 py-8" : "px-8 py-12"} grid ${isMobile ? "grid-cols-1" : "grid-cols-2"} gap-6 items-center`}>
        <div className="space-y-3">
          <h1 className={`${isMobile ? "text-2xl" : "text-3xl"} font-bold`}>
            {props.headline || "Headline toko Anda"}
          </h1>
          <p className="text-sm text-white/65">{props.subtitle || "Subtitle deskripsi singkat"}</p>
          {props.buttonText && (
            <span className="inline-block px-5 py-2 text-white text-xs font-semibold rounded" style={{ backgroundColor: props.primary }}>
              {props.buttonText}
            </span>
          )}
        </div>
        <div className="aspect-square overflow-hidden rounded-lg" style={{ backgroundColor: `${props.primary}16`, border: `1px solid ${props.primary}35` }}>
          {props.heroImageUrl ? (
            <img src={props.heroImageUrl} alt="" className="h-full w-full object-cover" />
          ) : null}
        </div>
      </section>
      {props.featuredEnabled && (
        <section className="px-6 pb-7">
          <FeaturedHeading title={props.featuredTitle} subtitle={props.featuredSubtitle} dark />
          <div className={`grid gap-3 ${isMobile ? "grid-cols-2" : "grid-cols-4"}`}>
            <ProductSkeleton count={isMobile ? Math.min(props.featuredLimit, 4) : Math.min(props.featuredLimit, 8)} primary={props.primary} secondary={props.secondary} rounded="rounded-lg" compact />
          </div>
        </section>
      )}
      <PreviewFooter logo={logo} desc={props.footerDesc} email={props.footerEmail} phone={props.footerPhone} showBranding={props.footerShowBranding} bg="#080b10" />
    </div>
  );
}

function OrganicPreview(props: PreviewProps) {
  const logo = props.logoText || props.tenantName;
  const isMobile = props.deviceMode === "mobile";

  return (
    <div style={{ backgroundColor: "#fefcf7" }}>
      <PreviewNav logo={logo} primary={props.primary} showShop={props.showShop} showFaq={props.showFaq} showTrack={props.showTrack} mobile={isMobile} />
      <section className={`${isMobile ? "px-5 py-10" : "px-10 py-14"} text-center`}>
        <div className="mx-auto mb-5 overflow-hidden rounded-full flex items-center justify-center" style={{ width: isMobile ? 112 : 156, height: isMobile ? 112 : 156, backgroundColor: `${props.primary}10`, border: `2px dashed ${props.primary}35` }}>
          {props.heroImageUrl ? (
            <img src={props.heroImageUrl} alt="" className="h-full w-full object-cover" />
          ) : (
            <span className="material-symbols-outlined text-[40px]" style={{ color: props.primary }}>eco</span>
          )}
        </div>
        <h1 className={`${isMobile ? "text-2xl" : "text-3xl"} font-semibold mb-2`} style={{ color: props.primary }}>
          {props.headline || "Headline toko Anda"}
        </h1>
        <p className="text-sm text-gray-600 mb-5 max-w-md mx-auto">{props.subtitle || "Subtitle deskripsi singkat"}</p>
        {props.buttonText && (
          <span className="inline-block px-6 py-2 text-white text-xs font-semibold rounded-full" style={{ backgroundColor: props.secondary }}>
            {props.buttonText}
          </span>
        )}
      </section>
      {props.featuredEnabled && (
        <section className="px-6 pb-7">
          <FeaturedHeading title={props.featuredTitle} subtitle={props.featuredSubtitle} align="center" />
          <div className={`grid gap-4 ${isMobile ? "grid-cols-1" : "grid-cols-2"}`}>
            <ProductSkeleton count={isMobile ? Math.min(props.featuredLimit, 2) : Math.min(props.featuredLimit, 6)} primary={props.primary} secondary={props.secondary} rounded="rounded-2xl" />
          </div>
        </section>
      )}
      <PreviewFooter logo={logo} desc={props.footerDesc} email={props.footerEmail} phone={props.footerPhone} showBranding={props.footerShowBranding} bg="#eef3e8" color="#1b3022" />
    </div>
  );
}



