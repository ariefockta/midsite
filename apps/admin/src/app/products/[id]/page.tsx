// Product detail / edit page with variants management
import Link from "next/link";
import { notFound } from "next/navigation";
import { addVariantAction, deleteVariantAction } from "./actions";

const POSTGREST_URL = process.env.POSTGREST_URL ?? "http://localhost:5430";

interface Variant {
  id: string;
  tenant_id: string;
  product_id: string;
  sku: string;
  title: string;
  price_idr: number;
  stock: number;
  is_active: boolean;
  created_at: string;
}

async function getProduct(id: string) {
  const res = await fetch(`${POSTGREST_URL}/product?id=eq.${id}&select=*`, { cache: "no-store" });
  if (!res.ok) return null;
  const rows = await res.json();
  return rows[0] ?? null;
}

async function getVariants(productId: string): Promise<Variant[]> {
  const res = await fetch(
    `${POSTGREST_URL}/variant?product_id=eq.${productId}&select=*`,
    { cache: "no-store" },
  );
  if (!res.ok) return [];
  return (await res.json()) as Variant[];
}

export default async function ProductDetailPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const product = await getProduct(id);
  if (!product) notFound();

  const variants = await getVariants(id);

  return (
    <div className="flex flex-col gap-6">
      <Link href="/products" className="text-body-md text-primary hover:underline flex items-center gap-1 w-fit">
        <span className="material-symbols-outlined text-[18px]">arrow_back</span>
        Kembali ke produk
      </Link>

      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-headline-md text-on-surface">{product.title}</h1>
          <p className="text-body-md text-on-surface-variant mt-1">/{product.slug}</p>
        </div>
        <span className={`px-4 py-1.5 rounded-full text-label-sm font-label font-medium ${
          product.status === "published" ? "bg-tertiary-container/20 text-tertiary" : "bg-surface-container-high text-on-surface-variant"
        }`}>
          {product.status}
        </span>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Main info */}
        <div className="lg:col-span-2 space-y-6">
          {/* Image */}
          <div className="bg-surface-container-lowest rounded-2xl border border-outline-variant/20 p-6 shadow-card">
            <h2 className="text-title-lg text-on-surface mb-4 flex items-center gap-2">
              <span className="material-symbols-outlined text-primary text-[20px]">image</span>
              Gambar
            </h2>
            <div className="aspect-video rounded-xl bg-surface-container-high flex items-center justify-center">
              <span className="material-symbols-outlined text-[48px] text-outline-variant/50">add_photo_alternate</span>
            </div>
          </div>

          {/* Description */}
          <div className="bg-surface-container-lowest rounded-2xl border border-outline-variant/20 p-6 shadow-card">
            <h2 className="text-title-lg text-on-surface mb-4 flex items-center gap-2">
              <span className="material-symbols-outlined text-primary text-[20px]">description</span>
              Deskripsi
            </h2>
            <p className="text-body-md text-on-surface-variant leading-relaxed">
              {product.description || "Belum ada deskripsi."}
            </p>
          </div>

          {/* Variants Table */}
          <div className="bg-surface-container-lowest rounded-2xl border border-outline-variant/20 p-6 shadow-card">
            <div className="flex items-center justify-between mb-4">
              <h2 className="text-title-lg text-on-surface flex items-center gap-2">
                <span className="material-symbols-outlined text-primary text-[20px]">style</span>
                Varian ({variants.length})
              </h2>
            </div>

            {variants.length > 0 ? (
              <div className="overflow-x-auto">
                <table className="w-full">
                  <thead>
                    <tr className="border-b border-outline-variant/30 bg-surface-container-low">
                      <th className="text-left px-4 py-3 text-label-sm font-label text-on-surface-variant uppercase tracking-wider">SKU</th>
                      <th className="text-left px-4 py-3 text-label-sm font-label text-on-surface-variant uppercase tracking-wider">Nama</th>
                      <th className="text-right px-4 py-3 text-label-sm font-label text-on-surface-variant uppercase tracking-wider">Harga</th>
                      <th className="text-right px-4 py-3 text-label-sm font-label text-on-surface-variant uppercase tracking-wider">Stok</th>
                      <th className="text-center px-4 py-3 text-label-sm font-label text-on-surface-variant uppercase tracking-wider">Status</th>
                      <th className="text-right px-4 py-3 text-label-sm font-label text-on-surface-variant uppercase tracking-wider">Aksi</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-outline-variant/20">
                    {variants.map((v) => (
                      <tr key={v.id} className="hover:bg-surface-container-low/50 transition-colors">
                        <td className="px-4 py-3 text-body-md font-mono text-on-surface">{v.sku}</td>
                        <td className="px-4 py-3 text-body-md text-on-surface font-medium">{v.title}</td>
                        <td className="px-4 py-3 text-body-md text-on-surface text-right font-semibold">
                          Rp {v.price_idr.toLocaleString("id-ID")}
                        </td>
                        <td className="px-4 py-3 text-body-md text-on-surface text-right">{v.stock}</td>
                        <td className="px-4 py-3 text-center">
                          <span className={`inline-flex px-2.5 py-0.5 rounded-full text-label-sm font-label font-medium ${
                            v.is_active
                              ? "bg-tertiary-container/20 text-tertiary"
                              : "bg-surface-container-high text-on-surface-variant"
                          }`}>
                            {v.is_active ? "Aktif" : "Nonaktif"}
                          </span>
                        </td>
                        <td className="px-4 py-3 text-right">
                          <form action={deleteVariantAction} className="inline">
                            <input type="hidden" name="id" value={v.id} />
                            <input type="hidden" name="product_id" value={product.id} />
                            <button
                              type="submit"
                              className="text-error hover:text-on-error-container transition-colors p-1 rounded-lg hover:bg-error-container/20"
                              title="Hapus varian"
                            >
                              <span className="material-symbols-outlined text-[18px]">delete</span>
                            </button>
                          </form>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            ) : (
              <p className="text-body-md text-on-surface-variant">Belum ada varian.</p>
            )}

            {/* Add Variant Form */}
            <div className="mt-6 pt-6 border-t border-outline-variant/20">
              <h3 className="text-body-md font-semibold text-on-surface mb-4 flex items-center gap-2">
                <span className="material-symbols-outlined text-primary text-[18px]">add</span>
                Tambah Varian
              </h3>
              <form action={addVariantAction} className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
                <input type="hidden" name="product_id" value={product.id} />
                <input type="hidden" name="tenant_id" value={product.tenant_id} />
                <input
                  name="sku"
                  placeholder="SKU"
                  required
                  className="px-4 py-2.5 rounded-xl border border-outline-variant bg-surface-container-lowest text-body-md text-on-surface placeholder:text-outline focus:outline-none focus:border-primary transition-colors"
                />
                <input
                  name="title"
                  placeholder="Nama varian (mis. Ukuran S)"
                  required
                  className="px-4 py-2.5 rounded-xl border border-outline-variant bg-surface-container-lowest text-body-md text-on-surface placeholder:text-outline focus:outline-none focus:border-primary transition-colors"
                />
                <input
                  name="price_idr"
                  type="number"
                  placeholder="Harga (Rp)"
                  required
                  min={0}
                  className="px-4 py-2.5 rounded-xl border border-outline-variant bg-surface-container-lowest text-body-md text-on-surface placeholder:text-outline focus:outline-none focus:border-primary transition-colors"
                />
                <input
                  name="stock"
                  type="number"
                  placeholder="Stok"
                  required
                  min={0}
                  className="px-4 py-2.5 rounded-xl border border-outline-variant bg-surface-container-lowest text-body-md text-on-surface placeholder:text-outline focus:outline-none focus:border-primary transition-colors"
                />
                <div className="sm:col-span-2 lg:col-span-2 flex justify-end">
                  <button
                    type="submit"
                    className="px-6 py-2.5 bg-primary text-on-primary rounded-full text-body-md font-medium hover:bg-tertiary transition-colors flex items-center gap-2"
                  >
                    <span className="material-symbols-outlined text-[18px]">add</span>
                    Tambah
                  </button>
                </div>
              </form>
            </div>
          </div>
        </div>

        {/* Sidebar */}
        <div className="space-y-6">
          <div className="bg-surface-container-lowest rounded-2xl border border-outline-variant/20 p-6 shadow-card">
            <h2 className="text-title-lg text-on-surface mb-4">Info</h2>
            <dl className="space-y-3 text-body-md">
              <div className="flex justify-between"><dt className="text-on-surface-variant">ID</dt><dd className="font-mono text-label-sm">{product.id.slice(0, 8)}</dd></div>
              <div className="flex justify-between"><dt className="text-on-surface-variant">Dibuat</dt><dd>{new Date(product.created_at).toLocaleDateString("id-ID")}</dd></div>
              <div className="flex justify-between"><dt className="text-on-surface-variant">Kategori</dt><dd>{product.category_id ? "—" : "Tanpa kategori"}</dd></div>
            </dl>
          </div>

          <div className="bg-surface-container-lowest rounded-2xl border border-outline-variant/20 p-6 shadow-card">
            <h2 className="text-title-lg text-on-surface mb-4">Aksi</h2>
            <div className="space-y-3">
              <a
                href={`http://demo.localhost:3000/p/${product.slug}`}
                target="_blank"
                rel="noreferrer"
                className="w-full flex items-center justify-center gap-2 py-2.5 rounded-full border border-outline-variant text-body-md text-on-surface hover:border-primary hover:text-primary transition-colors"
              >
                <span className="material-symbols-outlined text-[18px]">visibility</span>
                Lihat di Storefront
              </a>
              <button className="w-full py-2.5 rounded-full border border-error text-error text-body-md hover:bg-error-container/20 transition-colors">
                Hapus Produk
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
