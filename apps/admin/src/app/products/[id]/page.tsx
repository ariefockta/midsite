// Product detail / edit page with variants management
import Link from "next/link";
import { notFound } from "next/navigation";
import { adminGetTenantStoreType, adminListAffiliateLinks, adminListCategories, type AdminAffiliateLink } from "@/lib/insforge";
import { serviceHeaders } from "@/lib/postgrest-service";
import { addProductImageAction, addVariantAction, deleteVariantAction, updateProductAction, updateProductCategoryAction, updateVariantShippingAction } from "./actions";
import { addAffiliateLinkAction, deleteAffiliateLinkAction, updateAffiliateLinkAction } from "./actions";
import { deleteProductAction } from "./delete-action";
import { adminListProductSections } from "@/lib/product-sections";
import { SectionsManager } from "@/components/sections-manager";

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
  const res = await fetch(`${POSTGREST_URL}/product?id=eq.${id}&select=*,category(name,slug)`, { headers: serviceHeaders(), cache: "no-store" });
  if (!res.ok) return null;
  const rows = await res.json();
  return (rows[0] as Product | undefined) ?? null;
}

async function getVariants(productId: string): Promise<Variant[]> {
  const res = await fetch(
    `${POSTGREST_URL}/variant?product_id=eq.${productId}&select=*`,
    { headers: serviceHeaders(), cache: "no-store" },
  );
  if (!res.ok) return [];
  return (await res.json()) as Variant[];
}

async function getProductImages(productId: string): Promise<ProductImage[]> {
  const res = await fetch(
    `${POSTGREST_URL}/product_image?product_id=eq.${productId}&select=id,public_url,alt_text&order=order_index.asc`,
    { headers: serviceHeaders(), cache: "no-store" },
  );
  if (!res.ok) return [];
  return (await res.json()) as ProductImage[];
}

async function getTenantSubdomain(tenantId: string): Promise<string> {
  const res = await fetch(
    `${POSTGREST_URL}/tenant?id=eq.${tenantId}&select=subdomain`,
    { headers: serviceHeaders(), cache: "no-store" },
  );
  if (!res.ok) return "demo";
  const rows = await res.json();
  return rows[0]?.subdomain ?? "demo";
}

async function getProductReviews(productId: string): Promise<ProductReview[]> {
  const res = await fetch(
    `${POSTGREST_URL}/product_review?product_id=eq.${productId}&select=id,rating,title,comment,status,created_at,customer(name,email)&order=created_at.desc`,
    { headers: serviceHeaders(), cache: "no-store" },
  );
  return res.ok ? res.json() : [];
}

async function getSoldCount(tenantId: string, variantIds: string[]): Promise<number> {
  if (!variantIds.length) return 0;
  const orderRes = await fetch(
    `${POSTGREST_URL}/order?tenant_id=eq.${tenantId}&status=in.(paid,packed,shipped,delivered)&select=id`,
    { headers: serviceHeaders(), cache: "no-store" },
  );
  if (!orderRes.ok) return 0;
  const orderIds = ((await orderRes.json()) as Array<{ id: string }>).map((order) => order.id);
  if (!orderIds.length) return 0;
  const itemRes = await fetch(
    `${POSTGREST_URL}/order_item?order_id=in.(${orderIds.join(",")})&variant_id=in.(${variantIds.join(",")})&select=quantity`,
    { headers: serviceHeaders(), cache: "no-store" },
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
  const [storeType, affiliateLinks] = await Promise.all([
    adminGetTenantStoreType(product.tenant_id),
    adminListAffiliateLinks(id),
  ]);
  const isAffiliate = storeType === "affiliate";
  const isDropship = storeType === "dropship";
  const sections = isDropship ? await adminListProductSections(id) : [];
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

          {/* Variants */}
          <div className="bg-surface-container-lowest rounded-2xl border border-outline-variant/20 p-6 shadow-card">
            <div className="mb-5 flex flex-col gap-2">
              <div className="flex items-center justify-between gap-3">
                <h2 className="text-title-lg text-on-surface flex items-center gap-2">
                  <span className="material-symbols-outlined text-primary text-[20px]">style</span>
                  Varian Produk
                </h2>
                <span className="rounded-full bg-primary/10 px-3 py-1 text-label-sm font-semibold text-primary">
                  {visibleVariants.length} varian
                </span>
              </div>
              <p className="text-body-md text-on-surface-variant">
                Atur harga, SKU, berat, dan ukuran paket. Data berat dan dimensi dipakai untuk menghitung ongkir.
              </p>
            </div>

            {visibleVariants.length > 0 ? (
              <div className="space-y-4">
                {visibleVariants.map((v) => (
                  <article key={v.id} className="rounded-2xl border border-outline-variant/25 bg-surface-container-low p-4">
                    <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
                      <div>
                        <h3 className="text-title-sm font-semibold text-on-surface">{v.title}</h3>
                        <p className="mt-1 font-mono text-label-sm text-on-surface-variant">SKU: {v.sku}</p>
                      </div>
                      <div className="flex items-center gap-3">
                        <span className="rounded-full bg-surface-container-lowest px-4 py-2 text-body-md font-semibold text-on-surface">
                          Rp {v.price_idr.toLocaleString("id-ID")}
                        </span>
                        <form action={deleteVariantAction}>
                          <input type="hidden" name="id" value={v.id} />
                          <input type="hidden" name="product_id" value={product.id} />
                          <button
                            type="submit"
                            className="rounded-full p-2 text-error transition-colors hover:bg-error-container/20"
                            title="Hapus varian"
                            aria-label={`Hapus varian ${v.title}`}
                          >
                            <span className="material-symbols-outlined text-[18px]">delete</span>
                          </button>
                        </form>
                      </div>
                    </div>

                    <form action={updateVariantShippingAction} className="mt-4 rounded-xl bg-surface-container-lowest p-4">
                      <input type="hidden" name="variant_id" value={v.id} />
                      <input type="hidden" name="product_id" value={product.id} />
                      <div className="mb-3">
                        <p className="text-body-md font-semibold text-on-surface">Data pengiriman</p>
                        <p className="text-label-sm text-on-surface-variant">Isi berat dan ukuran paket setelah produk dikemas.</p>
                      </div>
                      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
                        <label className="space-y-1">
                          <span className="text-label-sm font-medium text-on-surface-variant">Berat paket</span>
                          <div className="flex overflow-hidden rounded-xl border border-outline-variant bg-surface-container-lowest focus-within:border-primary">
                            <input name="weight_gram" type="number" min={1} defaultValue={v.weight_gram ?? 1000} className="min-w-0 flex-1 px-3 py-2.5 text-body-md outline-none" />
                            <span className="border-l border-outline-variant bg-surface-container px-3 py-2.5 text-body-md text-on-surface-variant">gram</span>
                          </div>
                        </label>
                        <label className="space-y-1">
                          <span className="text-label-sm font-medium text-on-surface-variant">Panjang</span>
                          <div className="flex overflow-hidden rounded-xl border border-outline-variant bg-surface-container-lowest focus-within:border-primary">
                            <input name="length_cm" type="number" min={1} defaultValue={v.length_cm ?? 10} className="min-w-0 flex-1 px-3 py-2.5 text-body-md outline-none" />
                            <span className="border-l border-outline-variant bg-surface-container px-3 py-2.5 text-body-md text-on-surface-variant">cm</span>
                          </div>
                        </label>
                        <label className="space-y-1">
                          <span className="text-label-sm font-medium text-on-surface-variant">Lebar</span>
                          <div className="flex overflow-hidden rounded-xl border border-outline-variant bg-surface-container-lowest focus-within:border-primary">
                            <input name="width_cm" type="number" min={1} defaultValue={v.width_cm ?? 10} className="min-w-0 flex-1 px-3 py-2.5 text-body-md outline-none" />
                            <span className="border-l border-outline-variant bg-surface-container px-3 py-2.5 text-body-md text-on-surface-variant">cm</span>
                          </div>
                        </label>
                        <label className="space-y-1">
                          <span className="text-label-sm font-medium text-on-surface-variant">Tinggi</span>
                          <div className="flex overflow-hidden rounded-xl border border-outline-variant bg-surface-container-lowest focus-within:border-primary">
                            <input name="height_cm" type="number" min={1} defaultValue={v.height_cm ?? 10} className="min-w-0 flex-1 px-3 py-2.5 text-body-md outline-none" />
                            <span className="border-l border-outline-variant bg-surface-container px-3 py-2.5 text-body-md text-on-surface-variant">cm</span>
                          </div>
                        </label>
                      </div>
                      <div className="mt-4 flex justify-end">
                        <button className="rounded-full border border-primary px-5 py-2.5 text-body-md font-medium text-primary hover:bg-primary-container/20">
                          Simpan pengiriman
                        </button>
                      </div>
                    </form>
                  </article>
                ))}
              </div>
            ) : (
              <p className="text-body-md text-on-surface-variant">Belum ada varian.</p>
            )}

            {/* Add Variant Form */}
            <div className="mt-6 border-t border-outline-variant/20 pt-6">
              <h3 className="mb-2 flex items-center gap-2 text-body-md font-semibold text-on-surface">
                <span className="material-symbols-outlined text-primary text-[18px]">add</span>
                Tambah Varian
              </h3>
              <p className="mb-4 text-body-md text-on-surface-variant">
                Gunakan jika produk punya pilihan ukuran, warna, atau harga berbeda.
              </p>
              <form action={addVariantAction} className="space-y-4 rounded-2xl border border-outline-variant/25 bg-surface-container-low p-4">
                <input type="hidden" name="product_id" value={product.id} />
                <input type="hidden" name="tenant_id" value={product.tenant_id} />
                <div>
                  <p className="mb-3 text-label-md font-semibold text-on-surface">Info varian</p>
                  <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
                    <label className="space-y-1">
                      <span className="text-label-sm font-medium text-on-surface-variant">SKU</span>
                      <input name="sku" placeholder="KOB-M" required className="w-full rounded-xl border border-outline-variant bg-surface-container-lowest px-4 py-2.5 text-body-md text-on-surface focus:border-primary focus:outline-none" />
                    </label>
                    <label className="space-y-1">
                      <span className="text-label-sm font-medium text-on-surface-variant">Nama varian</span>
                      <input name="title" placeholder="Ukuran M / Warna Hitam" required className="w-full rounded-xl border border-outline-variant bg-surface-container-lowest px-4 py-2.5 text-body-md text-on-surface focus:border-primary focus:outline-none" />
                    </label>
                    <label className="space-y-1">
                      <span className="text-label-sm font-medium text-on-surface-variant">Harga</span>
                      <div className="flex overflow-hidden rounded-xl border border-outline-variant bg-surface-container-lowest focus-within:border-primary">
                        <span className="border-r border-outline-variant bg-surface-container px-3 py-2.5 text-body-md text-on-surface-variant">Rp</span>
                        <input name="price_idr" type="number" min={1} placeholder="50000" required className="min-w-0 flex-1 px-3 py-2.5 text-body-md outline-none" />
                      </div>
                    </label>
                  </div>
                </div>
                <div>
                  <p className="mb-1 text-label-md font-semibold text-on-surface">Berat & ukuran paket</p>
                  <p className="mb-3 text-label-sm text-on-surface-variant">Isi estimasi satu produk setelah dikemas.</p>
                  <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
                    <label className="space-y-1">
                      <span className="text-label-sm font-medium text-on-surface-variant">Berat paket</span>
                      <div className="flex overflow-hidden rounded-xl border border-outline-variant bg-surface-container-lowest focus-within:border-primary">
                        <input name="weight_gram" type="number" min={1} defaultValue={1000} required className="min-w-0 flex-1 px-3 py-2.5 text-body-md outline-none" />
                        <span className="border-l border-outline-variant bg-surface-container px-3 py-2.5 text-body-md text-on-surface-variant">gram</span>
                      </div>
                    </label>
                    <label className="space-y-1">
                      <span className="text-label-sm font-medium text-on-surface-variant">Panjang</span>
                      <div className="flex overflow-hidden rounded-xl border border-outline-variant bg-surface-container-lowest focus-within:border-primary">
                        <input name="length_cm" type="number" min={1} defaultValue={10} required className="min-w-0 flex-1 px-3 py-2.5 text-body-md outline-none" />
                        <span className="border-l border-outline-variant bg-surface-container px-3 py-2.5 text-body-md text-on-surface-variant">cm</span>
                      </div>
                    </label>
                    <label className="space-y-1">
                      <span className="text-label-sm font-medium text-on-surface-variant">Lebar</span>
                      <div className="flex overflow-hidden rounded-xl border border-outline-variant bg-surface-container-lowest focus-within:border-primary">
                        <input name="width_cm" type="number" min={1} defaultValue={10} required className="min-w-0 flex-1 px-3 py-2.5 text-body-md outline-none" />
                        <span className="border-l border-outline-variant bg-surface-container px-3 py-2.5 text-body-md text-on-surface-variant">cm</span>
                      </div>
                    </label>
                    <label className="space-y-1">
                      <span className="text-label-sm font-medium text-on-surface-variant">Tinggi</span>
                      <div className="flex overflow-hidden rounded-xl border border-outline-variant bg-surface-container-lowest focus-within:border-primary">
                        <input name="height_cm" type="number" min={1} defaultValue={10} required className="min-w-0 flex-1 px-3 py-2.5 text-body-md outline-none" />
                        <span className="border-l border-outline-variant bg-surface-container px-3 py-2.5 text-body-md text-on-surface-variant">cm</span>
                      </div>
                    </label>
                  </div>
                </div>
                <div className="flex justify-end">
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

          {/* Affiliate Links (only for affiliate stores) */}
          {isAffiliate && (
            <div className="bg-surface-container-lowest rounded-2xl border border-outline-variant/20 p-6 shadow-card">
              <div className="mb-5 flex flex-col gap-2">
                <div className="flex items-center justify-between gap-3">
                  <h2 className="text-title-lg text-on-surface flex items-center gap-2">
                    <span className="material-symbols-outlined text-primary text-[20px]">link</span>
                    Tautan Afiliasi
                  </h2>
                  <span className="rounded-full bg-primary/10 px-3 py-1 text-label-sm font-semibold text-primary">
                    {affiliateLinks.length} tautan
                  </span>
                </div>
                <p className="text-body-md text-on-surface-variant">
                  Tombol pembelian per marketplace yang tampil di halaman produk afiliasi. Urutan mengikuti nilai &quot;Urutan&quot; (0-99).
                </p>
              </div>

              {affiliateLinks.length > 0 ? (
                <div className="space-y-4">
                  {affiliateLinks.map((link: AdminAffiliateLink) => (
                    <article key={link.id} className="rounded-2xl border border-outline-variant/25 bg-surface-container-low p-4">
                      <form action={updateAffiliateLinkAction} className="space-y-3">
                        <input type="hidden" name="id" value={link.id} />
                        <input type="hidden" name="product_id" value={product.id} />
                        <div className="grid grid-cols-1 gap-3 sm:grid-cols-[minmax(0,1fr)_minmax(0,1fr)_auto]">
                          <label className="space-y-1">
                            <span className="text-label-sm font-medium text-on-surface-variant">Marketplace</span>
                            <select
                              name="marketplace"
                              defaultValue={link.marketplace}
                              className="w-full rounded-xl border border-outline-variant bg-surface-container-lowest px-3 py-2.5 text-body-md text-on-surface focus:border-primary focus:outline-none"
                            >
                              <option value="shopee">Shopee</option>
                              <option value="tokopedia">Tokopedia</option>
                              <option value="lazada">Lazada</option>
                              <option value="tiktok">TikTok Shop</option>
                              <option value="other">Lainnya</option>
                            </select>
                          </label>
                          <label className="space-y-1">
                            <span className="text-label-sm font-medium text-on-surface-variant">Label</span>
                            <input
                              name="label"
                              defaultValue={link.label}
                              placeholder="Beli di Shopee"
                              className="w-full rounded-xl border border-outline-variant bg-surface-container-lowest px-3 py-2.5 text-body-md text-on-surface focus:border-primary focus:outline-none"
                            />
                          </label>
                          <label className="space-y-1">
                            <span className="text-label-sm font-medium text-on-surface-variant">Urutan</span>
                            <input
                              name="order_index"
                              type="number"
                              min={0}
                              max={99}
                              defaultValue={link.order_index}
                              className="w-full rounded-xl border border-outline-variant bg-surface-container-lowest px-3 py-2.5 text-body-md text-on-surface focus:border-primary focus:outline-none sm:w-24"
                            />
                          </label>
                        </div>
                        <div className="grid grid-cols-1 gap-3 sm:grid-cols-[minmax(0,2fr)_minmax(0,1fr)]">
                          <label className="space-y-1">
                            <span className="text-label-sm font-medium text-on-surface-variant">URL</span>
                            <input
                              name="url"
                              type="url"
                              required
                              defaultValue={link.url}
                              placeholder="https://shopee.co.id/..."
                              className="w-full rounded-xl border border-outline-variant bg-surface-container-lowest px-3 py-2.5 text-body-md text-on-surface focus:border-primary focus:outline-none"
                            />
                          </label>
                          <label className="space-y-1">
                            <span className="text-label-sm font-medium text-on-surface-variant">Ikon (opsional)</span>
                            <input
                              name="icon"
                              defaultValue={link.icon}
                              placeholder="Material Symbols, mis. storefront"
                              className="w-full rounded-xl border border-outline-variant bg-surface-container-lowest px-3 py-2.5 text-body-md text-on-surface focus:border-primary focus:outline-none"
                            />
                          </label>
                        </div>
                        <div className="flex items-center justify-end gap-2">
                          <button
                            type="submit"
                            className="rounded-full border border-primary px-5 py-2.5 text-body-md font-medium text-primary hover:bg-primary-container/20"
                          >
                            Simpan
                          </button>
                        </div>
                      </form>
                      <form action={deleteAffiliateLinkAction} className="mt-2 flex justify-end border-t border-outline-variant/20 pt-3">
                        <input type="hidden" name="id" value={link.id} />
                        <input type="hidden" name="product_id" value={product.id} />
                        <button
                          type="submit"
                          className="inline-flex items-center gap-1 rounded-full px-3 py-1.5 text-label-sm text-error transition-colors hover:bg-error-container/20"
                          title="Hapus tautan"
                          aria-label="Hapus tautan afiliasi"
                        >
                          <span className="material-symbols-outlined text-[16px]">delete</span>
                          Hapus
                        </button>
                      </form>
                    </article>
                  ))}
                </div>
              ) : (
                <p className="text-body-md text-on-surface-variant">Belum ada tautan afiliasi.</p>
              )}

              {/* Add affiliate link */}
              <div className="mt-6 border-t border-outline-variant/20 pt-6">
                <h3 className="mb-4 flex items-center gap-2 text-body-md font-semibold text-on-surface">
                  <span className="material-symbols-outlined text-primary text-[18px]">add</span>
                  Tambah Tautan
                </h3>
                <form action={addAffiliateLinkAction} className="space-y-4 rounded-2xl border border-outline-variant/25 bg-surface-container-low p-4">
                  <input type="hidden" name="product_id" value={product.id} />
                  <input type="hidden" name="tenant_id" value={product.tenant_id} />
                  <div className="grid grid-cols-1 gap-3 sm:grid-cols-[minmax(0,1fr)_minmax(0,1fr)_auto]">
                    <label className="space-y-1">
                      <span className="text-label-sm font-medium text-on-surface-variant">Marketplace</span>
                      <select
                        name="marketplace"
                        defaultValue="shopee"
                        className="w-full rounded-xl border border-outline-variant bg-surface-container-lowest px-3 py-2.5 text-body-md text-on-surface focus:border-primary focus:outline-none"
                      >
                        <option value="shopee">Shopee</option>
                        <option value="tokopedia">Tokopedia</option>
                        <option value="lazada">Lazada</option>
                        <option value="tiktok">TikTok Shop</option>
                        <option value="other">Lainnya</option>
                      </select>
                    </label>
                    <label className="space-y-1">
                      <span className="text-label-sm font-medium text-on-surface-variant">Label</span>
                      <input
                        name="label"
                        placeholder="Beli di Shopee"
                        className="w-full rounded-xl border border-outline-variant bg-surface-container-lowest px-3 py-2.5 text-body-md text-on-surface focus:border-primary focus:outline-none"
                      />
                    </label>
                    <label className="space-y-1">
                      <span className="text-label-sm font-medium text-on-surface-variant">Urutan</span>
                      <input
                        name="order_index"
                        type="number"
                        min={0}
                        max={99}
                        defaultValue={0}
                        className="w-full rounded-xl border border-outline-variant bg-surface-container-lowest px-3 py-2.5 text-body-md text-on-surface focus:border-primary focus:outline-none sm:w-24"
                      />
                    </label>
                  </div>
                  <div className="grid grid-cols-1 gap-3 sm:grid-cols-[minmax(0,2fr)_minmax(0,1fr)]">
                    <label className="space-y-1">
                      <span className="text-label-sm font-medium text-on-surface-variant">URL</span>
                      <input
                        name="url"
                        type="url"
                        required
                        placeholder="https://shopee.co.id/..."
                        className="w-full rounded-xl border border-outline-variant bg-surface-container-lowest px-3 py-2.5 text-body-md text-on-surface focus:border-primary focus:outline-none"
                      />
                    </label>
                    <label className="space-y-1">
                      <span className="text-label-sm font-medium text-on-surface-variant">Ikon (opsional)</span>
                      <input
                        name="icon"
                        placeholder="Material Symbols, mis. storefront"
                        className="w-full rounded-xl border border-outline-variant bg-surface-container-lowest px-3 py-2.5 text-body-md text-on-surface focus:border-primary focus:outline-none"
                      />
                    </label>
                  </div>
                  <div className="flex justify-end">
                    <button
                      type="submit"
                      className="flex items-center gap-2 rounded-full bg-primary px-6 py-2.5 text-body-md font-medium text-on-primary transition-colors hover:bg-tertiary"
                    >
                      <span className="material-symbols-outlined text-[18px]">add</span>
                      Tambah
                    </button>
                  </div>
                </form>
              </div>
            </div>
          )}

          {/* Product sections (only for dropship stores) */}
          {isDropship && (
            <SectionsManager productId={product.id} tenantId={product.tenant_id} sections={sections} />
          )}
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
            <h2 className="text-title-lg text-on-surface mb-2">Pratinjau</h2>
            <p className="mb-4 text-body-md text-on-surface-variant">
              Cek tampilan produk di storefront setelah perubahan disimpan.
            </p>
            <div className="space-y-3">
              <a
                href={`http://${subdomain}.localhost:3000/p/${product.slug}`}
                target="_blank"
                rel="noreferrer"
                className="w-full flex items-center justify-center gap-2 py-2.5 rounded-full bg-primary text-body-md font-medium text-on-primary hover:bg-primary/90 transition-colors"
              >
                <span className="material-symbols-outlined text-[18px]">visibility</span>
                Lihat di Storefront
              </a>
            </div>
          </div>

          <details className="bg-surface-container-lowest rounded-2xl border border-error/20 p-6 shadow-card">
            <summary className="cursor-pointer list-none text-title-sm font-semibold text-error">
              Zona bahaya
            </summary>
            <p className="mt-2 text-body-md text-on-surface-variant">
              Hapus produk hanya jika benar-benar tidak digunakan lagi.
            </p>
            <div className="mt-4">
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
          </details>
        </div>
      </div>
    </div>
  );
}
