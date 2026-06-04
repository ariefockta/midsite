import Link from "next/link";
import { adminListProducts, adminListTenants } from "@/lib/insforge";
import { formatRupiah } from "@/lib/utils";

interface Props {
  searchParams: Promise<{ tenant?: string }>;
}

export default async function ProductsPage({ searchParams }: Props) {
  const sp = await searchParams;
  const tenants = await adminListTenants();
  const activeTenant = tenants.find((t) => t.id === sp.tenant) ?? tenants[0] ?? null;

  if (!activeTenant) {
    return (
      <div>
        <h1 className="text-headline-md text-on-surface">Produk</h1>
        <p className="mt-4 text-body-md text-on-surface-variant bg-surface-container-lowest rounded-2xl border border-outline-variant/20 p-6">
          Belum ada tenant. Jalankan migrasi seed lebih dulu.
        </p>
      </div>
    );
  }

  const products = await adminListProducts(activeTenant.id);

  return (
    <div className="flex flex-col gap-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-headline-md text-on-surface">Produk</h1>
          <p className="text-body-md text-on-surface-variant mt-1">
            {activeTenant.name} — {products.length} produk
          </p>
        </div>
        <Link
          href="/products/new"
          className="bg-primary text-on-primary text-body-md font-semibold py-3 px-6 rounded-full hover:bg-primary-container transition-all shadow-card flex items-center gap-2"
        >
          <span className="material-symbols-outlined text-[18px]">add</span>
          Tambah Produk
        </Link>
      </div>

      {/* Search & Filter bar */}
      <div className="flex items-center gap-4">
        <div className="flex-1 relative">
          <span className="material-symbols-outlined absolute left-3 top-1/2 -translate-y-1/2 text-on-surface-variant text-[20px]">
            search
          </span>
          <input
            type="text"
            placeholder="Cari produk..."
            className="w-full pl-10 pr-4 py-3 rounded-xl border border-outline-variant bg-surface-container-lowest text-body-md focus:outline-none focus:ring-2 focus:ring-primary focus:border-primary transition-all"
          />
        </div>
        <button className="flex items-center gap-2 px-4 py-3 rounded-xl border border-outline-variant text-body-md text-on-surface-variant hover:bg-surface-container transition-colors">
          <span className="material-symbols-outlined text-[18px]">filter_list</span>
          Filter
        </button>
      </div>

      {/* Product Table */}
      {products.length === 0 ? (
        <div className="bg-surface-container-lowest rounded-2xl border border-outline-variant/20 p-12 text-center shadow-card">
          <span className="material-symbols-outlined text-[48px] text-outline-variant/50">inventory_2</span>
          <p className="mt-4 text-body-lg text-on-surface-variant">Belum ada produk.</p>
          <Link
            href="/products/new"
            className="mt-4 inline-flex items-center gap-2 text-primary font-semibold text-body-md hover:underline"
          >
            <span className="material-symbols-outlined text-[18px]">add</span>
            Tambah produk pertama
          </Link>
        </div>
      ) : (
        <div className="bg-surface-container-lowest rounded-2xl border border-outline-variant/20 shadow-card overflow-hidden">
          <table className="w-full">
            <thead>
              <tr className="border-b border-outline-variant/30">
                <th className="text-left px-6 py-4 text-label-sm font-label text-on-surface-variant uppercase tracking-wider">
                  Produk
                </th>
                <th className="text-left px-6 py-4 text-label-sm font-label text-on-surface-variant uppercase tracking-wider hidden md:table-cell">
                  SKU
                </th>
                <th className="text-left px-6 py-4 text-label-sm font-label text-on-surface-variant uppercase tracking-wider">
                  Status
                </th>
                <th className="text-right px-6 py-4 text-label-sm font-label text-on-surface-variant uppercase tracking-wider hidden md:table-cell">
                  Dibuat
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-outline-variant/20">
              {products.map((p) => (
                <tr key={p.id} className="hover:bg-surface-container-low/50 transition-colors">
                  <td className="px-6 py-4">
                    <div className="flex items-center gap-4">
                      <div className="w-12 h-12 rounded-lg bg-surface-container-high flex items-center justify-center flex-shrink-0">
                        <span className="material-symbols-outlined text-[20px] text-outline-variant">
                          image
                        </span>
                      </div>
                      <div>
                        <Link
                          href={`/products/${p.id}` as never}
                          className="text-body-md font-semibold text-on-surface hover:text-primary transition-colors"
                        >
                          {p.title}
                        </Link>
                        <p className="text-label-sm font-label text-on-surface-variant">/{p.slug}</p>
                      </div>
                    </div>
                  </td>
                  <td className="px-6 py-4 text-body-md text-on-surface-variant font-mono hidden md:table-cell">
                    —
                  </td>
                  <td className="px-6 py-4">
                    <span
                      className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-label-sm font-label font-medium ${
                        p.status === "published"
                          ? "bg-tertiary-container/20 text-tertiary"
                          : "bg-surface-container-high text-on-surface-variant"
                      }`}
                    >
                      <span className={`w-1.5 h-1.5 rounded-full ${p.status === "published" ? "bg-tertiary" : "bg-outline"}`} />
                      {p.status === "published" ? "Published" : "Draft"}
                    </span>
                  </td>
                  <td className="px-6 py-4 text-body-md text-on-surface-variant text-right hidden md:table-cell">
                    {new Date(p.created_at).toLocaleDateString("id-ID")}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
