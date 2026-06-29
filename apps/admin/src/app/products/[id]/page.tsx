// Product detail / edit page with variants management
import Link from "next/link";
import { notFound } from "next/navigation";
import { adminListCategories } from "@/lib/insforge";
import { addProductImageAction, addVariantAction, deleteVariantAction, updateProductAction, updateProductCategoryAction, updateVariantShippingAction } from "./actions";
import { deleteProductAction } from "./delete-action";

const POSTGREST_URL = process.env.POSTGREST_URL ?? "http://localhost:5430";

interface Variant {
  id: string;
  tenant_id: string;
  product_id: string;
  sku: string;
  title: string;
  price_idr: number;
  backorder_enabled: boolean;
  image_url: string | null;
  weight_gram: number;
  length_cm: number;
  width_cm: number;
  height_cm: number;
  created_at: string;
}

interface ProductImage {
  id: string;
  public_url: string;
  alt_text: string;
}
interface ProductCategory {
  name: string;
  slug: string;
}

interface Product {
  id: string;
  tenant_id: string;
  category_id: string | null;
  slug: string;
  title: string;
  description: string;
  status: "draft" | "published";
  created_at: string;
  category?: ProductCategory | null;
}

interface ProductReview {
  id: string;
  rating: number;
  title: string;
  comment: string;
  status: "published" | "hidden";
  created_at: string;
  customer: { name: string; email: string } | null;
}

async function getProduct(id: string): Promise<Product | null> {
  const res = await fetch(`${POSTGREST_URL}/product?id=eq.${id}&select=*,category(name,slug)`, { cache: "no-store" });
  if (!res.ok) return null;
  const rows = await res.json();
  return (rows[0] as Product | undefined) ?? null;
}

async function getVariants(productId: string): Promise<Variant[]> {
  const res = await fetch(
    `${POSTGREST_URL}/variant?product_id=eq.${productId}&select=*`,
    { cache: "no-store" },
  );
  if (!res.ok) return [];
  return (await res.json()) as Variant[];
}

async function getProductImages(productId: string): Promise<ProductImage[]> {
  const res = await fetch(
    `${POSTGREST_URL}/product_image?product_id=eq.${productId}&select=id,public_url,alt_text&order=order_index.asc`,
    { cache: "no-store" },
  );
  if (!res.ok) return [];
  return (await res.json()) as ProductImage[];
}

async function getTenantSubdomain(tenantId: string): Promise<string> {
  const res = await fetch(
    `${POSTGREST_URL}/tenant?id=eq.${tenantId}&select=subdomain`,
    { cache: "no-store" },
  );
  if (!res.ok) return "demo";
  const rows = await res.json();
  return rows[0]?.subdomain ?? "demo";
}

async function getProductReviews(productId: string): Promise<ProductReview[]> {
  const res = await fetch(
    `${POSTGREST_URL}/product_review?product_id=eq.${productId}&select=id,rating,title,comment,status,created_at,customer(name,email)&order=created_at.desc`,
    { cache: "no-store" },
  );
  return res.ok ? res.json() : [];
}

async function getSoldCount(tenantId: string, variantIds: string[]): Promise<number> {
  if (!variantIds.length) return 0;
  const orderRes = await fetch(
    `${POSTGREST_URL}/order?tenant_id=eq.${tenantId}&status=in.(paid,packed,shipped,delivered)&select=id`,
    { cache: "no-store" },
  );
  if (!orderRes.ok) return 0;
  const orderIds = ((await orderRes.json()) as Array<{ id: string }>).map((order) => order.id);
  if (!orderIds.length) return 0;
  const itemRes = await fetch(
    `${POSTGREST_URL}/order_item?order_id=in.(${orderIds.join(",")})&variant_id=in.(${variantIds.join(",")})&select=quantity`,
    { cache: "no-store" },
  );
  if (!itemRes.ok) return 0;
  return ((await itemRes.json()) as Array<{ quantity: number }>).reduce((sum, item) => sum + item.quantity, 0);
}

export default async function ProductDetailPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const product = await getProduct(id);
  if (!product) notFound();

  const [variants, images, subdomain, categories, reviews] = await Promise.all([
    getVariants(id),
    getProductImages(id),
    getTenantSubdomain(product.tenant_id),
    adminListCategories(product.tenant_id),
    getProductReviews(id),
  ]);
  const soldCount = await getSoldCount(product.tenant_id, variants.map((variant) => variant.id));
  const ratingAverage = reviews.length
    ? reviews.reduce((sum, review) => sum + review.rating, 0) / reviews.length
    : 0;
  const visibleVariants =
    variants.length > 1
      ? variants.filter((variant) => variant.title.toLowerCase() !== "default")
      : variants;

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
          {/* Images */}
          <div className="bg-surface-container-lowest rounded-2xl border border-outline-variant/20 p-6 shadow-card">
            <h2 className="text-title-lg text-on-surface mb-4 flex items-center gap-2">
              <span className="material-symbols-outlined text-primary text-[20px]">image</span>
              Gambar
            </h2>
            {images.length > 0 ? (
              <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-3">
                {images.map((img) => (
                  <div key={img.id} className="relative aspect-square rounded-xl overflow-hidden border border-outline-variant/30">
                    <img
                      src={img.public_url}
                      alt={img.alt_text || product.title}
                      className="w-full h-full object-cover"
                    />
                  </div>
                ))}
              </div>
            ) : (
              <div className="aspect-video rounded-xl bg-surface-container-high flex items-center justify-center">
                <span className="material-symbols-outlined text-[48px] text-outline-variant/50">add_photo_alternate</span>
              </div>
            )}
            <form action={addProductImageAction} className="mt-5 flex flex-col gap-3 border-t border-outline-variant/20 pt-5">
              <input type="hidden" name="product_id" value={product.id} />
              <input type="hidden" name="tenant_id" value={product.tenant_id} />
              <input type="hidden" name="title" value={product.title} />
              <label className="text-label-md font-medium text-on-surface">Tambah gambar</label>
              <input
                name="image"
                type="file"
                accept="image/jpeg,image/png,image/webp"
                className="rounded-xl border border-outline-variant bg-surface-container-lowest px-4 py-3 text-body-md text-on-surface"
              />
              <button className="w-fit rounded-full bg-primary px-5 py-2.5 text-body-md font-medium text-on-primary hover:bg-primary/90">
                Upload Gambar
              </button>
            </form>
          </div>

          {/* Description */}
          <div className="bg-surface-container-lowest rounded-2xl border border-outline-variant/20 p-6 shadow-card">
            <h2 className="text-title-lg text-on-surface mb-4 flex items-center gap-2">
              <span className="material-symbols-outlined text-primary text-[20px]">description</span>
              Deskripsi
            </h2>
            <form action={updateProductAction} className="space-y-4">
              <input type="hidden" name="product_id" value={product.id} />
              <div className="space-y-2">
                <label className="text-label-md font-medium text-on-surface">Judul produk</label>
                <input
                  name="title"
                  required
                  defaultValue={product.title}
                  className="w-full rounded-xl border border-outline-variant bg-surface-container-lowest px-4 py-3 text-body-md text-on-surface focus:outline-none focus:border-primary"
                />
              </div>
              <div className="space-y-2">
                <label className="text-label-md font-medium text-on-surface">Deskripsi</label>
                <textarea
                  name="description"
                  rows={5}
                  defaultValue={product.description}
                  className="w-full rounded-xl border border-outline-variant bg-surface-container-lowest px-4 py-3 text-body-md text-on-surface focus:outline-none focus:border-primary"
                  placeholder="Deskripsi produk"
                />
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-[1fr_auto] gap-3 items-end">
                <div className="space-y-2">
                  <label className="text-label-md font-medium text-on-surface">Status</label>
                  <select
                    name="status"
                    defaultValue={product.status}
                    className="w-full rounded-xl border border-outline-variant bg-surface-container-lowest px-4 py-3 text-body-md text-on-surface focus:outline-none focus:border-primary"
                  >
                    <option value="draft">Draft</option>
                    <option value="published">Published</option>
                  </select>
                </div>
                <button className="rounded-full bg-primary px-6 py-3 text-body-md font-medium text-on-primary hover:bg-primary/90">
                  Simpan Produk
                </button>
              </div>
            </form>
          </div>

          {/* Variants Table */}
          <div className="bg-surface-container-lowest rounded-2xl border border-outline-variant/20 p-6 shadow-card">
            <div className="flex items-center justify-between mb-4">
              <h2 className="text-title-lg text-on-surface flex items-center gap-2">
                <span className="material-symbols-outlined text-primary text-[20px]">style</span>
                Varian ({visibleVariants.length})
              </h2>
            </div>

            {visibleVariants.length > 0 ? (
              <div className="overflow-x-auto">
                <table className="w-full">
                  <thead>
                    <tr className="border-b border-outline-variant/30 bg-surface-container-low">
                      <th className="text-left px-4 py-3 text-label-sm font-label text-on-surface-variant uppercase tracking-wider">SKU</th>
                      <th className="text-left px-4 py-3 text-label-sm font-label text-on-surface-variant uppercase tracking-wider">Nama</th>
                      <th className="text-right px-4 py-3 text-label-sm font-label text-on-surface-variant uppercase tracking-wider">Harga</th>
                      <th className="text-left px-4 py-3 text-label-sm font-label text-on-surface-variant uppercase tracking-wider">Pengiriman</th>
                      <th className="text-right px-4 py-3 text-label-sm font-label text-on-surface-variant uppercase tracking-wider">Aksi</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-outline-variant/20">
                    {visibleVariants.map((v) => (
                      <tr key={v.id} className="hover:bg-surface-container-low/50 transition-colors">
                        <td className="px-4 py-3 text-body-md font-mono text-on-surface">{v.sku}</td>
                        <td className="px-4 py-3 text-body-md text-on-surface font-medium">{v.title}</td>
                        <td className="px-4 py-3 text-body-md text-on-surface text-right font-semibold">
                          Rp {v.price_idr.toLocaleString("id-ID")}
                        </td>
                        <td className="px-4 py-3">
                          <form action={updateVariantShippingAction} className="grid min-w-[300px] grid-cols-4 gap-2">
                            <input type="hidden" name="variant_id" value={v.id} />
                            <input type="hidden" name="product_id" value={product.id} />
                            <input name="weight_gram" type="number" min={1} defaultValue={v.weight_gram ?? 1000} title="Berat (gram)" aria-label="Berat gram" className="w-20 rounded-lg border border-outline-variant px-2 py-1.5 text-sm" />
                            <input name="length_cm" type="number" min={1} defaultValue={v.length_cm ?? 10} title="Panjang (cm)" aria-label="Panjang cm" className="w-16 rounded-lg border border-outline-variant px-2 py-1.5 text-sm" />
                            <input name="width_cm" type="number" min={1} defaultValue={v.width_cm ?? 10} title="Lebar (cm)" aria-label="Lebar cm" className="w-16 rounded-lg border border-outline-variant px-2 py-1.5 text-sm" />
                            <input name="height_cm" type="number" min={1} defaultValue={v.height_cm ?? 10} title="Tinggi (cm)" aria-label="Tinggi cm" className="w-16 rounded-lg border border-outline-variant px-2 py-1.5 text-sm" />
                            <button className="col-span-4 rounded-full border border-primary px-3 py-1.5 text-label-sm font-medium text-primary">Simpan berat & dimensi</button>
                          </form>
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
                  min={1}
                  className="px-4 py-2.5 rounded-xl border border-outline-variant bg-surface-container-lowest text-body-md text-on-surface placeholder:text-outline focus:outline-none focus:border-primary transition-colors"
                />
                <input name="weight_gram" type="number" min={1} defaultValue={1000} placeholder="Berat (gram)" required className="px-4 py-2.5 rounded-xl border border-outline-variant bg-surface-container-lowest text-body-md text-on-surface" />
                <input name="length_cm" type="number" min={1} defaultValue={10} placeholder="Panjang (cm)" required className="px-4 py-2.5 rounded-xl border border-outline-variant bg-surface-container-lowest text-body-md text-on-surface" />
                <input name="width_cm" type="number" min={1} defaultValue={10} placeholder="Lebar (cm)" required className="px-4 py-2.5 rounded-xl border border-outline-variant bg-surface-container-lowest text-body-md text-on-surface" />
                <input name="height_cm" type="number" min={1} defaultValue={10} placeholder="Tinggi (cm)" required className="px-4 py-2.5 rounded-xl border border-outline-variant bg-surface-container-lowest text-body-md text-on-surface" />
                <div className="sm:col-span-2 lg:col-span-3 flex justify-end">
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
              <div className="flex justify-between"><dt className="text-on-surface-variant">Kategori</dt><dd>{product.category?.name ?? "Tanpa kategori"}</dd></div>
            </dl>
            <form action={updateProductCategoryAction} className="mt-5 pt-5 border-t border-outline-variant/20 space-y-3">
              <input type="hidden" name="product_id" value={product.id} />
              <label htmlFor="category_id" className="text-label-md font-medium text-on-surface">
                Ubah kategori
              </label>
              <select
                id="category_id"
                name="category_id"
                defaultValue={product.category_id ?? ""}
                className="w-full rounded-xl border border-outline-variant bg-surface-container-lowest px-3 py-2.5 text-body-md text-on-surface focus:outline-none focus:border-primary transition-colors"
              >
                <option value="">Tanpa kategori</option>
                {categories.map((category) => (
                  <option key={category.id} value={category.id}>
                    {category.name}
                  </option>
                ))}
              </select>
              <button
                type="submit"
                className="w-full py-2.5 rounded-full bg-primary text-on-primary text-body-md font-medium hover:bg-primary/90 transition-colors"
              >
                Simpan Kategori
              </button>
            </form>
          </div>

          <div className="bg-surface-container-lowest rounded-2xl border border-outline-variant/20 p-6 shadow-card">
            <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
              <div>
                <h2 className="text-title-lg text-on-surface flex items-center gap-2">
                  <span className="material-symbols-outlined text-secondary">star</span>
                  Review Customer
                </h2>
                <p className="mt-1 text-body-md text-on-surface-variant">
                  {ratingAverage ? `${ratingAverage.toFixed(1)} / 5 dari ${reviews.length} review` : "Belum ada review"}
                </p>
              </div>
              <div className="rounded-full bg-primary/10 px-4 py-2 text-body-md font-semibold text-primary">
                {soldCount} terjual
              </div>
            </div>
            <div className="mt-5 space-y-3">
              {reviews.map((review) => (
                <article key={review.id} className="rounded-xl border border-outline-variant/30 bg-surface-container-low p-4">
                  <div className="flex items-center justify-between gap-3">
                    <div className="flex gap-0.5 text-secondary">
                      {[1, 2, 3, 4, 5].map((value) => (
                        <span
                          key={value}
                          className="material-symbols-outlined text-[17px]"
                          style={{ fontVariationSettings: value <= review.rating ? "'FILL' 1" : "'FILL' 0" }}
                        >
                          star
                        </span>
                      ))}
                    </div>
                    <span className="text-label-sm text-on-surface-variant">{review.status}</span>
                  </div>
                  {review.title && <h3 className="mt-2 text-body-md font-semibold text-on-surface">{review.title}</h3>}
                  <p className="mt-1 text-body-md text-on-surface-variant">{review.comment}</p>
                  <p className="mt-3 text-label-sm text-on-surface-variant">
                    {review.customer?.name || review.customer?.email || "Customer"} · {new Date(review.created_at).toLocaleDateString("id-ID")}
                  </p>
                </article>
              ))}
            </div>
          </div>

          <div className="bg-surface-container-lowest rounded-2xl border border-outline-variant/20 p-6 shadow-card">
            <h2 className="text-title-lg text-on-surface mb-4">Aksi</h2>
            <div className="space-y-3">
              <a
                href={`http://${subdomain}.localhost:3000/p/${product.slug}`}
                target="_blank"
                rel="noreferrer"
                className="w-full flex items-center justify-center gap-2 py-2.5 rounded-full border border-outline-variant text-body-md text-on-surface hover:border-primary hover:text-primary transition-colors"
              >
                <span className="material-symbols-outlined text-[18px]">visibility</span>
                Lihat di Storefront
              </a>
              <form action={deleteProductAction}>
                <input type="hidden" name="product_id" value={product.id} />
                <button
                  type="submit"
                  className="w-full py-2.5 rounded-full border border-error text-error text-body-md hover:bg-error-container/20 transition-colors"
                >
                  Hapus Produk
                </button>
              </form>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
