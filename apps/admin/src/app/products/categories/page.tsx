import { adminListCategories, adminListProducts, adminListTenants } from "@/lib/insforge";
import { createCategoryAction, deleteCategoryAction } from "./actions";
import { getTenantQuota } from "@/lib/quota";
import { canAddCategory } from "@midsite/shared/plans";
import Link from "next/link";

interface Props {
  searchParams: Promise<{ tenant?: string }>;
}

export default async function ProductCategoriesPage({ searchParams }: Props) {
  const sp = await searchParams;
  const tenants = await adminListTenants();
  const activeTenant = tenants.find((t) => t.id === sp.tenant) ?? tenants[0] ?? null;

  if (!activeTenant) {
    return (
      <div>
        <h1 className="text-headline-md text-on-surface">Kategori Produk</h1>
        <p className="mt-4 text-body-md text-on-surface-variant bg-surface-container-lowest rounded-2xl border border-outline-variant/20 p-6">
          Belum ada tenant. Jalankan migrasi seed lebih dulu.
        </p>
      </div>
    );
  }

  const [categories, products] = await Promise.all([
    adminListCategories(activeTenant.id),
    adminListProducts(activeTenant.id),
  ]);

  const quota = await getTenantQuota(activeTenant.id);
  const canAdd = canAddCategory(quota.planId, categories.length);

  const productCountByCategory = new Map<string, number>();
  for (const product of products) {
    if (!product.category_id) continue;
    productCountByCategory.set(
      product.category_id,
      (productCountByCategory.get(product.category_id) ?? 0) + 1,
    );
  }

  return (
    <div className="flex flex-col gap-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-headline-md text-on-surface">Kategori Produk</h1>
          <p className="text-body-md text-on-surface-variant mt-1">
            {activeTenant.name} - {categories.length} kategori
          </p>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-[minmax(0,1fr)_360px] gap-6">
        <div className="bg-surface-container-lowest rounded-2xl border border-outline-variant/20 shadow-card overflow-hidden">
          {categories.length === 0 ? (
            <div className="p-12 text-center">
              <span className="material-symbols-outlined text-[48px] text-outline-variant/50">category</span>
              <p className="mt-4 text-body-lg text-on-surface-variant">Belum ada kategori.</p>
            </div>
          ) : (
            <table className="w-full">
              <thead>
                <tr className="border-b border-outline-variant/30">
                  <th className="text-left px-6 py-4 text-label-sm font-label text-on-surface-variant uppercase tracking-wider">
                    Nama
                  </th>
                  <th className="text-right px-6 py-4 text-label-sm font-label text-on-surface-variant uppercase tracking-wider">
                    Produk
                  </th>
                  <th className="text-right px-6 py-4 text-label-sm font-label text-on-surface-variant uppercase tracking-wider">
                    Aksi
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-outline-variant/20">
                {categories.map((category) => {
                  const productCount = productCountByCategory.get(category.id) ?? 0;

                  return (
                    <tr key={category.id} className="hover:bg-surface-container-low/50 transition-colors">
                      <td className="px-6 py-4">
                        <p className="text-body-md font-semibold text-on-surface">{category.name}</p>
                      </td>
                      <td className="px-6 py-4 text-body-md text-on-surface-variant text-right">
                        {productCount}
                      </td>
                      <td className="px-6 py-4 text-right">
                        <form action={deleteCategoryAction} className="inline">
                          <input type="hidden" name="category_id" value={category.id} />
                          <button
                            type="submit"
                            disabled={productCount > 0}
                            title={productCount > 0 ? "Kategori masih dipakai produk" : "Hapus kategori"}
                            className="text-error hover:text-on-error-container transition-colors p-1 rounded-lg hover:bg-error-container/20 disabled:opacity-40 disabled:cursor-not-allowed disabled:hover:bg-transparent"
                          >
                            <span className="material-symbols-outlined text-[18px]">delete</span>
                          </button>
                        </form>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          )}
        </div>

        <form
          action={createCategoryAction}
          className="bg-surface-container-lowest rounded-2xl border border-outline-variant/20 p-6 shadow-card h-fit space-y-4"
        >
          <input type="hidden" name="tenant_id" value={activeTenant.id} />
          <div>
            <h2 className="text-title-lg text-on-surface">Tambah Kategori</h2>
            <p className="text-body-sm text-on-surface-variant mt-1">
              Kategori bisa dipilih saat membuat atau mengubah produk.
            </p>
          </div>
          {canAdd ? (
            <>
              <div className="space-y-2">
                <label htmlFor="name" className="text-label-md font-medium text-on-surface">
                  Nama kategori
                </label>
                <input
                  id="name"
                  name="name"
                  required
                  maxLength={120}
                  placeholder="mis. Pakaian"
                  className="w-full rounded-xl border border-outline-variant bg-surface-container-lowest px-4 py-3 text-body-md text-on-surface focus:outline-none focus:ring-2 focus:ring-primary focus:border-primary transition-all"
                />
              </div>
              <button
                type="submit"
                className="w-full bg-primary text-on-primary text-body-md font-semibold py-3 rounded-full hover:bg-primary/90 transition-all shadow-card flex items-center justify-center gap-2"
              >
                <span className="material-symbols-outlined text-[18px]">add</span>
                Simpan Kategori
              </button>
              {quota.plan.maxCategories !== -1 && (
                <p className="text-label-sm text-on-surface-variant text-center">
                  {categories.length}/{quota.plan.maxCategories} kategori terpakai
                </p>
              )}
            </>
          ) : (
            <div className="p-4 rounded-xl bg-secondary-container/10 border border-secondary/20 text-center space-y-3">
              <span className="material-symbols-outlined text-[32px] text-secondary">lock</span>
              <p className="text-body-md text-on-surface-variant">
                Limit {quota.plan.maxCategories} kategori tercapai.
              </p>
              <Link
                href="/billing"
                className="inline-flex items-center gap-2 bg-primary text-on-primary text-body-md font-semibold py-2.5 px-5 rounded-full hover:bg-primary/90 transition-all"
              >
                <span className="material-symbols-outlined text-[18px]">upgrade</span>
                Upgrade ke Pro
              </Link>
            </div>
          )}
        </form>
      </div>
    </div>
  );
}
