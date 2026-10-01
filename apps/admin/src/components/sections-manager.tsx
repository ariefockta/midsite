// Admin CMS UI for managing a dropship product's landing sections.
// Server component: each mutation is a <form action={serverAction}>, mirroring
// the variant/image CRUD pattern in products/[id]/page.tsx. Rendered only when
// the tenant's store_type === 'dropship'.

import {
  addSectionAction,
  deleteSectionAction,
  moveSectionAction,
  updateSectionAction,
} from "@/app/products/[id]/section-actions";
import {
  PRODUCT_SECTION_TYPES,
  type AdminProductSection,
} from "@/lib/product-sections";

interface Props {
  productId: string;
  tenantId: string;
  sections: AdminProductSection[];
}

const TYPE_LABEL: Record<string, string> = {
  hero: "Hero",
  text: "Teks",
  image: "Gambar",
  features: "Fitur (config_json.items[])",
  cta: "Tombol CTA",
  faq: "FAQ (config_json.items[])",
  video: "Video",
};

const inputCls =
  "w-full rounded-xl border border-outline-variant bg-surface-container-lowest px-3 py-2.5 text-body-md text-on-surface focus:outline-none focus:border-primary";

function stringifyConfig(config: Record<string, unknown>): string {
  if (!config || Object.keys(config).length === 0) return "";
  try {
    return JSON.stringify(config, null, 2);
  } catch {
    return "";
  }
}

export function SectionsManager({ productId, tenantId, sections }: Props) {
  return (
    <div className="bg-surface-container-lowest rounded-2xl border border-outline-variant/20 p-6 shadow-card">
      <div className="mb-5 flex items-center justify-between gap-3">
        <h2 className="text-title-lg text-on-surface flex items-center gap-2">
          <span className="material-symbols-outlined text-primary text-[20px]">view_agenda</span>
          Section Landing Page
        </h2>
        <span className="rounded-full bg-primary/10 px-3 py-1 text-label-sm font-semibold text-primary">
          {sections.length} section
        </span>
      </div>
      <p className="mb-5 text-body-md text-on-surface-variant">
        Susun halaman produk dropship dari blok-blok section, terurut dari atas ke bawah.
        Untuk tipe <code>features</code> dan <code>faq</code>, isi <code>config_json</code>{" "}
        dengan bentuk <code>{"{ \"items\": [ ... ] }"}</code>.
      </p>

      {/* Existing sections */}
      {sections.length > 0 ? (
        <div className="space-y-4">
          {sections.map((section, i) => (
            <article key={section.id} className="rounded-2xl border border-outline-variant/25 bg-surface-container-low p-4">
              <div className="mb-3 flex items-center justify-between gap-3">
                <div className="flex items-center gap-2">
                  <span className="rounded-full bg-surface-container-lowest px-3 py-1 text-label-sm font-semibold text-on-surface">
                    #{section.order_index} · {TYPE_LABEL[section.section_type] ?? section.section_type}
                  </span>
                </div>
                <div className="flex items-center gap-1">
                  <form action={moveSectionAction}>
                    <input type="hidden" name="product_id" value={productId} />
                    <input type="hidden" name="id" value={section.id} />
                    <input type="hidden" name="direction" value="up" />
                    <button
                      type="submit"
                      disabled={i === 0}
                      className="rounded-full p-2 text-on-surface-variant transition-colors hover:bg-surface-container disabled:opacity-30"
                      title="Naikkan"
                      aria-label="Naikkan section"
                    >
                      <span className="material-symbols-outlined text-[18px]">arrow_upward</span>
                    </button>
                  </form>
                  <form action={moveSectionAction}>
                    <input type="hidden" name="product_id" value={productId} />
                    <input type="hidden" name="id" value={section.id} />
                    <input type="hidden" name="direction" value="down" />
                    <button
                      type="submit"
                      disabled={i === sections.length - 1}
                      className="rounded-full p-2 text-on-surface-variant transition-colors hover:bg-surface-container disabled:opacity-30"
                      title="Turunkan"
                      aria-label="Turunkan section"
                    >
                      <span className="material-symbols-outlined text-[18px]">arrow_downward</span>
                    </button>
                  </form>
                  <form action={deleteSectionAction}>
                    <input type="hidden" name="product_id" value={productId} />
                    <input type="hidden" name="id" value={section.id} />
                    <button
                      type="submit"
                      className="rounded-full p-2 text-error transition-colors hover:bg-error-container/20"
                      title="Hapus section"
                      aria-label="Hapus section"
                    >
                      <span className="material-symbols-outlined text-[18px]">delete</span>
                    </button>
                  </form>
                </div>
              </div>

              <form action={updateSectionAction} className="space-y-3">
                <input type="hidden" name="product_id" value={productId} />
                <input type="hidden" name="id" value={section.id} />
                <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                  <label className="space-y-1">
                    <span className="text-label-sm font-medium text-on-surface-variant">Heading</span>
                    <input name="heading" defaultValue={section.heading} className={inputCls} />
                  </label>
                  <label className="space-y-1">
                    <span className="text-label-sm font-medium text-on-surface-variant">Media URL (gambar/video)</span>
                    <input name="media_url" defaultValue={section.media_url} className={inputCls} />
                  </label>
                </div>
                <label className="block space-y-1">
                  <span className="text-label-sm font-medium text-on-surface-variant">Body</span>
                  <textarea name="body" rows={3} defaultValue={section.body} className={inputCls} />
                </label>
                <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                  <label className="space-y-1">
                    <span className="text-label-sm font-medium text-on-surface-variant">Label CTA</span>
                    <input name="cta_label" defaultValue={section.cta_label} className={inputCls} />
                  </label>
                  <label className="space-y-1">
                    <span className="text-label-sm font-medium text-on-surface-variant">URL CTA</span>
                    <input name="cta_url" defaultValue={section.cta_url} className={inputCls} />
                  </label>
                </div>
                <label className="block space-y-1">
                  <span className="text-label-sm font-medium text-on-surface-variant">config_json (opsional)</span>
                  <textarea
                    name="config_json"
                    rows={4}
                    defaultValue={stringifyConfig(section.config_json)}
                    placeholder='{ "items": [ { "title": "..." } ] }'
                    className={`${inputCls} font-mono text-label-sm`}
                  />
                </label>
                <div className="flex justify-end">
                  <button className="rounded-full border border-primary px-5 py-2.5 text-body-md font-medium text-primary hover:bg-primary-container/20">
                    Simpan section
                  </button>
                </div>
              </form>
            </article>
          ))}
        </div>
      ) : (
        <p className="text-body-md text-on-surface-variant">Belum ada section. Tambahkan di bawah.</p>
      )}

      {/* Add section */}
      <div className="mt-6 border-t border-outline-variant/20 pt-6">
        <h3 className="mb-4 flex items-center gap-2 text-body-md font-semibold text-on-surface">
          <span className="material-symbols-outlined text-primary text-[18px]">add</span>
          Tambah section
        </h3>
        <form action={addSectionAction} className="space-y-3 rounded-2xl border border-outline-variant/25 bg-surface-container-low p-4">
          <input type="hidden" name="product_id" value={productId} />
          <input type="hidden" name="tenant_id" value={tenantId} />
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <label className="space-y-1">
              <span className="text-label-sm font-medium text-on-surface-variant">Tipe section</span>
              <select name="section_type" defaultValue="hero" className={inputCls}>
                {PRODUCT_SECTION_TYPES.map((t) => (
                  <option key={t} value={t}>
                    {TYPE_LABEL[t] ?? t}
                  </option>
                ))}
              </select>
            </label>
            <label className="space-y-1">
              <span className="text-label-sm font-medium text-on-surface-variant">Heading</span>
              <input name="heading" className={inputCls} />
            </label>
          </div>
          <label className="block space-y-1">
            <span className="text-label-sm font-medium text-on-surface-variant">Body</span>
            <textarea name="body" rows={2} className={inputCls} />
          </label>
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <label className="space-y-1">
              <span className="text-label-sm font-medium text-on-surface-variant">Media URL</span>
              <input name="media_url" className={inputCls} />
            </label>
            <label className="space-y-1">
              <span className="text-label-sm font-medium text-on-surface-variant">Label CTA</span>
              <input name="cta_label" className={inputCls} />
            </label>
          </div>
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <label className="space-y-1">
              <span className="text-label-sm font-medium text-on-surface-variant">URL CTA</span>
              <input name="cta_url" className={inputCls} />
            </label>
            <label className="space-y-1">
              <span className="text-label-sm font-medium text-on-surface-variant">config_json (opsional)</span>
              <input
                name="config_json"
                placeholder='{ "items": [ ... ] }'
                className={`${inputCls} font-mono text-label-sm`}
              />
            </label>
          </div>
          <div className="flex justify-end">
            <button
              type="submit"
              className="flex items-center gap-2 rounded-full bg-primary px-6 py-2.5 text-body-md font-medium text-on-primary transition-colors hover:bg-primary/90"
            >
              <span className="material-symbols-outlined text-[18px]">add</span>
              Tambah section
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
