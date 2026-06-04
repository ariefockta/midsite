import { adminListTenants } from "@/lib/insforge";
import { Card, CardContent, CardHeader, CardTitle } from "@midsite/shared/ui";
import NewProductForm from "./form";
import { createProductAction } from "./actions";
import { getTenantQuota } from "@/lib/quota";
import Link from "next/link";

export default async function NewProductPage() {
  const tenants = await adminListTenants();
  if (tenants.length === 0) {
    return (
      <div>
        <h1 className="text-2xl font-bold">Tambah produk</h1>
        <p className="mt-4 rounded-md border border-amber-300 bg-amber-50 p-4 text-sm text-amber-900">
          Belum ada tenant. Jalankan migrasi seed lebih dulu.
        </p>
      </div>
    );
  }

  // Check quota for first tenant (in multi-tenant admin, use session tenant)
  const quota = await getTenantQuota(tenants[0].id);

  if (!quota.canAddProduct) {
    return (
      <div className="max-w-2xl">
        <Card>
          <CardHeader>
            <CardTitle>Batas Produk Tercapai</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-center py-8">
              <span className="material-symbols-outlined text-[48px] text-secondary">inventory_2</span>
              <p className="mt-4 text-body-lg text-on-surface">
                Paket <strong>{quota.plan.name}</strong> Anda hanya mendukung maksimal <strong>{quota.plan.maxProducts}</strong> produk.
              </p>
              <p className="mt-2 text-body-md text-on-surface-variant">
                Saat ini Anda sudah memiliki {quota.productCount} produk.
              </p>
              <Link
                href="/billing"
                className="mt-6 inline-block bg-primary text-on-primary text-body-md font-semibold py-3 px-8 rounded-full hover:bg-primary-container transition-colors"
              >
                Upgrade Paket
              </Link>
            </div>
          </CardContent>
        </Card>
      </div>
    );
  }

  return (
    <div className="max-w-2xl">
      <Card>
        <CardHeader>
          <CardTitle>Tambah produk</CardTitle>
          <p className="text-label-sm text-on-surface-variant mt-1">
            {quota.productCount}/{quota.plan.maxProducts === -1 ? "∞" : quota.plan.maxProducts} produk terpakai (Paket {quota.plan.name})
          </p>
        </CardHeader>
        <CardContent>
          <NewProductForm tenants={tenants} action={createProductAction} />
        </CardContent>
      </Card>
    </div>
  );
}
