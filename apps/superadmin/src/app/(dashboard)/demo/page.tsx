// Demo Store Management — Super Admin
import { addDemoProductAction, deleteDemoProductAction, saveDemoThemeAction, saveDemoContentAction } from "./actions";

const POSTGREST_URL = process.env.POSTGREST_URL ?? "http://localhost:5430";
const DEMO_TENANT_ID = "d2a80464-2959-4bc6-b85e-dde09bbfd791";

const TEMPLATES = [
  { id: "lentera", name: "Starter", desc: "Bersih & minimalis" },
  { id: "nusantara", name: "Katalog", desc: "Grid produk menonjol" },
  { id: "kopi", name: "Boutique", desc: "Elegan & hangat" },
  { id: "tekno", name: "Modern", desc: "Tajam & profesional" },
  { id: "alam", name: "Organic", desc: "Natural & lembut" },
];

interface Product {
  id: string;
  title: string;
  slug: string;
  status: string;
  created_at: string;
}

interface ThemeSettings {
  template_id: string | null;
  primary_color: string | null;
  secondary_color: string | null;
  content_json: {
    hero?: { headline?: string; subtitle?: string; buttonText?: string };
  } | null;
}

async function fetchProducts(): Promise<Product[]> {
  const res = await fetch(
    `${POSTGREST_URL}/product?tenant_id=eq.${DEMO_TENANT_ID}&select=id,title,slug,status,created_at&order=created_at.desc`,
    { cache: "no-store" },
  );
  return res.ok ? res.json() : [];
}

async function fetchTheme(): Promise<ThemeSettings | null> {
  const res = await fetch(
    `${POSTGREST_URL}/theme_settings?tenant_id=eq.${DEMO_TENANT_ID}&select=template_id,primary_color,secondary_color,content_json&limit=1`,
    { cache: "no-store" },
  );
  if (!res.ok) return null;
  const rows = await res.json();
  return rows[0] ?? null;
}

export default async function DemoStorePage() {
  const [products, theme] = await Promise.all([fetchProducts(), fetchTheme()]);

  const currentTemplate = theme?.template_id ?? "lentera";
  const primaryColor = theme?.primary_color ?? "#00535b";
  const secondaryColor = theme?.secondary_color ?? "#8e4e14";
  const heroHeadline = theme?.content_json?.hero?.headline ?? "";
  const heroSubtitle = theme?.content_json?.hero?.subtitle ?? "";
  const heroButtonText = theme?.content_json?.hero?.buttonText ?? "";

  return (
    <div className="space-y-8">
      {/* Header */}
      <div className="flex items-center justify-between flex-wrap gap-4">
        <div>
          <h1 className="text-headline-md text-on-surface font-bold">Demo Store</h1>
          <p className="text-body-md text-on-surface-variant mt-1">
            Kelola toko demo yang ditampilkan ke calon merchant
          </p>
        </div>
        <a
          href="http://demo.localhost:3000"
          target="_blank"
          rel="noopener noreferrer"
          className="inline-flex items-center gap-2 px-5 py-2.5 bg-tertiary text-on-tertiary rounded-full text-label-lg font-semibold hover:bg-tertiary/90 transition-colors"
        >
          <span className="material-symbols-outlined text-[20px]">open_in_new</span>
          Buka Demo
        </a>
      </div>

      {/* Products Section */}
      <section className="bg-surface-container-lowest rounded-2xl border border-outline-variant/20 shadow-card">
        <div className="flex items-center justify-between px-6 py-4 border-b border-outline-variant/20">
          <h2 className="text-title-md text-on-surface font-semibold">
            Produk Demo ({products.length})
          </h2>
        </div>

        {/* Product Table */}
        {products.length > 0 ? (
          <div className="overflow-x-auto">
            <table className="w-full">
              <thead>
                <tr className="border-b border-outline-variant/30 bg-surface-container-low">
                  <th className="text-left px-6 py-3 text-label-md font-semibold text-on-surface-variant">PRODUK</th>
                  <th className="text-left px-6 py-3 text-label-md font-semibold text-on-surface-variant">SLUG</th>
                  <th className="text-left px-6 py-3 text-label-md font-semibold text-on-surface-variant">STATUS</th>
                  <th className="text-left px-6 py-3 text-label-md font-semibold text-on-surface-variant">TANGGAL</th>
                  <th className="text-right px-6 py-3 text-label-md font-semibold text-on-surface-variant">AKSI</th>
                </tr>
              </thead>
              <tbody>
                {products.map((p) => (
                  <tr key={p.id} className="border-b border-outline-variant/20 hover:bg-surface-container-low/50 transition-colors">
                    <td className="px-6 py-3 text-body-md text-on-surface font-medium">{p.title}</td>
                    <td className="px-6 py-3 text-body-md text-primary font-mono text-sm">{p.slug}</td>
                    <td className="px-6 py-3">
                      <span className={`px-3 py-1 rounded-full text-label-sm font-semibold ${
                        p.status === "published"
                          ? "bg-tertiary-container/20 text-tertiary"
                          : "bg-surface-container text-on-surface-variant"
                      }`}>
                        {p.status}
                      </span>
                    </td>
                    <td className="px-6 py-3 text-body-md text-on-surface-variant">
                      {new Date(p.created_at).toLocaleDateString("id-ID", { day: "numeric", month: "short", year: "numeric" })}
                    </td>
                    <td className="px-6 py-3 text-right">
                      <form action={deleteDemoProductAction} className="inline">
                        <input type="hidden" name="id" value={p.id} />
                        <button
                          type="submit"
                          className="inline-flex items-center gap-1 px-3 py-1.5 text-error hover:bg-error-container/10 rounded-lg text-label-sm font-medium transition-colors"
                        >
                          <span className="material-symbols-outlined text-[18px]">delete</span>
                          Hapus
                        </button>
                      </form>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : (
          <div className="px-6 py-8 text-center text-body-md text-on-surface-variant">
            Belum ada produk demo.
          </div>
        )}

        {/* Add Product Form */}
        <div className="border-t border-outline-variant/20 px-6 py-5">
          <h3 className="text-title-sm text-on-surface font-semibold mb-4">Tambah Produk</h3>
          <form action={addDemoProductAction} className="space-y-4">
            <div className="flex flex-wrap gap-3 items-end">
              <div className="flex-1 min-w-[180px]">
                <label className="text-label-sm text-on-surface-variant block mb-1">Judul</label>
                <input
                  name="title"
                  required
                  placeholder="Nama produk"
                  className="w-full px-3 py-2 rounded-lg border border-outline-variant bg-surface-container-lowest text-body-md text-on-surface focus:outline-none focus:ring-2 focus:ring-tertiary/30"
                />
              </div>
              <div className="w-[120px]">
                <label className="text-label-sm text-on-surface-variant block mb-1">SKU</label>
                <input
                  name="sku"
                  required
                  placeholder="SKU-001"
                  className="w-full px-3 py-2 rounded-lg border border-outline-variant bg-surface-container-lowest text-body-md text-on-surface focus:outline-none focus:ring-2 focus:ring-tertiary/30"
                />
              </div>
              <div className="w-[140px]">
                <label className="text-label-sm text-on-surface-variant block mb-1">Harga (Rp)</label>
                <input
                  name="price_idr"
                  type="number"
                  required
                  min="1"
                  placeholder="50000"
                  className="w-full px-3 py-2 rounded-lg border border-outline-variant bg-surface-container-lowest text-body-md text-on-surface focus:outline-none focus:ring-2 focus:ring-tertiary/30"
                />
              </div>
            </div>
            <div>
              <label className="text-label-sm text-on-surface-variant block mb-1">Gambar Produk (URL)</label>
              <input
                name="image_url"
                type="url"
                placeholder="https://example.com/image.jpg atau kosongkan"
                className="w-full px-3 py-2 rounded-lg border border-outline-variant bg-surface-container-lowest text-body-md text-on-surface focus:outline-none focus:ring-2 focus:ring-tertiary/30"
              />
              <p className="text-label-sm text-on-surface-variant mt-1">Upload gambar ke hosting (Imgur, Cloudinary, dll) lalu paste URL-nya di sini.</p>
            </div>
            <div className="flex items-center gap-4">
              <label className="flex items-center gap-2 cursor-pointer">
                <input type="checkbox" name="publish" defaultChecked className="w-4 h-4 rounded accent-tertiary" />
                <span className="text-label-sm text-on-surface-variant">Publish</span>
              </label>
              <button
                type="submit"
                className="px-5 py-2 bg-tertiary text-on-tertiary rounded-full text-label-lg font-semibold hover:bg-tertiary/90 transition-colors"
              >
                + Tambah
              </button>
            </div>
          </form>
        </div>
      </section>

      {/* Theme Editor Section */}
      <section className="bg-surface-container-lowest rounded-2xl border border-outline-variant/20 shadow-card">
        <div className="px-6 py-4 border-b border-outline-variant/20">
          <h2 className="text-title-md text-on-surface font-semibold">Template & Warna</h2>
        </div>
        <form action={saveDemoThemeAction} className="px-6 py-5 space-y-5">
          {/* Template picker */}
          <div>
            <label className="text-label-sm text-on-surface-variant block mb-2">Template</label>
            <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-3">
              {TEMPLATES.map((t) => (
                <label
                  key={t.id}
                  className={`relative flex flex-col items-center p-4 rounded-xl border-2 cursor-pointer transition-all ${
                    currentTemplate === t.id
                      ? "border-tertiary bg-tertiary/5"
                      : "border-outline-variant/30 hover:border-outline-variant"
                  }`}
                >
                  <input
                    type="radio"
                    name="template"
                    value={t.id}
                    defaultChecked={currentTemplate === t.id}
                    className="sr-only"
                  />
                  <span className="material-symbols-outlined text-[28px] text-on-surface-variant mb-1">web</span>
                  <span className="text-label-md text-on-surface font-medium">{t.name}</span>
                  <span className="text-label-sm text-on-surface-variant">{t.desc}</span>
                </label>
              ))}
            </div>
          </div>

          {/* Color pickers */}
          <div className="flex flex-wrap gap-6">
            <div>
              <label className="text-label-sm text-on-surface-variant block mb-1">Primary Color</label>
              <div className="flex items-center gap-2">
                <input
                  type="color"
                  name="primary_color"
                  defaultValue={primaryColor}
                  className="w-10 h-10 rounded-lg border border-outline-variant cursor-pointer"
                />
                <span className="text-body-sm text-on-surface-variant font-mono">{primaryColor}</span>
              </div>
            </div>
            <div>
              <label className="text-label-sm text-on-surface-variant block mb-1">Secondary Color</label>
              <div className="flex items-center gap-2">
                <input
                  type="color"
                  name="secondary_color"
                  defaultValue={secondaryColor}
                  className="w-10 h-10 rounded-lg border border-outline-variant cursor-pointer"
                />
                <span className="text-body-sm text-on-surface-variant font-mono">{secondaryColor}</span>
              </div>
            </div>
          </div>

          <button
            type="submit"
            className="px-5 py-2.5 bg-tertiary text-on-tertiary rounded-full text-label-lg font-semibold hover:bg-tertiary/90 transition-colors"
          >
            Simpan Tema
          </button>
        </form>
      </section>

      {/* Content Editor Section */}
      <section className="bg-surface-container-lowest rounded-2xl border border-outline-variant/20 shadow-card">
        <div className="px-6 py-4 border-b border-outline-variant/20">
          <h2 className="text-title-md text-on-surface font-semibold">Konten Hero</h2>
        </div>
        <form action={saveDemoContentAction} className="px-6 py-5 space-y-4">
          <div>
            <label className="text-label-sm text-on-surface-variant block mb-1">Headline</label>
            <input
              name="hero_headline"
              defaultValue={heroHeadline}
              placeholder="Buat Toko Online Dalam Hitungan Menit"
              className="w-full px-3 py-2 rounded-lg border border-outline-variant bg-surface-container-lowest text-body-md text-on-surface focus:outline-none focus:ring-2 focus:ring-tertiary/30"
            />
          </div>
          <div>
            <label className="text-label-sm text-on-surface-variant block mb-1">Subtitle</label>
            <input
              name="hero_subtitle"
              defaultValue={heroSubtitle}
              placeholder="Platform e-commerce all-in-one untuk UMKM Indonesia"
              className="w-full px-3 py-2 rounded-lg border border-outline-variant bg-surface-container-lowest text-body-md text-on-surface focus:outline-none focus:ring-2 focus:ring-tertiary/30"
            />
          </div>
          <div className="w-full sm:w-1/2">
            <label className="text-label-sm text-on-surface-variant block mb-1">Tombol CTA</label>
            <input
              name="hero_button_text"
              defaultValue={heroButtonText}
              placeholder="Belanja Sekarang"
              className="w-full px-3 py-2 rounded-lg border border-outline-variant bg-surface-container-lowest text-body-md text-on-surface focus:outline-none focus:ring-2 focus:ring-tertiary/30"
            />
          </div>
          <button
            type="submit"
            className="px-5 py-2.5 bg-tertiary text-on-tertiary rounded-full text-label-lg font-semibold hover:bg-tertiary/90 transition-colors"
          >
            Simpan Konten
          </button>
        </form>
      </section>
    </div>
  );
}
