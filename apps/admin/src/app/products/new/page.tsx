import { adminListCategories, adminListTenants } from "@/lib/insforge";
import NewProductForm from "./form";
import { createProductAction } from "./actions";
import { getTenantQuota } from "@/lib/quota";
import Link from "next/link";
import { getLocale } from "@/lib/locale";

export default async function NewProductPage() {
  const locale = await getLocale();
  const en = locale === "en";
  const tenants = await adminListTenants();
  if (tenants.length === 0) {
    return (
      <div>
        <h1 className="text-headline-md text-on-surface">{en ? "Add product" : "Tambah produk"}</h1>
        <p className="mt-4 rounded-md border border-amber-300 bg-amber-50 p-4 text-sm text-amber-900">
          {en ? "No tenant found. Run the seed migration first." : "Belum ada tenant. Jalankan migrasi seed lebih dulu."}
        </p>
      </div>
    );
  }

  const activeTenant = tenants[0];
  if (!activeTenant) {
    return null;
  }

  // Check quota for first tenant (in multi-tenant admin, use session tenant)
  const quota = await getTenantQuota(activeTenant.id);
  const categories = await adminListCategories(activeTenant.id);

  if (!quota.canAddProduct) {
    return (
      <div className="max-w-lg mx-auto">
        <div className="text-center py-16">
          <span className="material-symbols-outlined text-[48px] text-secondary">inventory_2</span>
          <h1 className="mt-4 text-headline-md text-on-surface">{en ? "Product Limit Reached" : "Batas Produk Tercapai"}</h1>
          <p className="mt-4 text-body-lg text-on-surface">
            {en ? "Your" : "Paket"} <strong>{quota.plan.name}</strong> {en ? "plan supports a maximum of" : "Anda hanya mendukung maksimal"} <strong>{quota.plan.maxProducts}</strong> {en ? "products." : "produk."}
          </p>
          <p className="mt-2 text-body-md text-on-surface-variant">
            {en ? `You currently have ${quota.productCount} products.` : `Saat ini Anda sudah memiliki ${quota.productCount} produk.`}
          </p>
          <Link
            href="/billing"
            className="mt-6 inline-block bg-primary text-on-primary text-body-md font-semibold py-3 px-8 rounded-full hover:bg-primary-container transition-colors"
          >
            {en ? "Upgrade Plan" : "Upgrade Paket"}
          </Link>
        </div>
      </div>
    );
  }

  return (
    <div className="max-w-2xl">
      <h1 className="text-headline-md text-on-surface mb-2">{en ? "Add product" : "Tambah produk"}</h1>
      <p className="text-body-md text-on-surface-variant mb-6">
        {quota.productCount}/{quota.plan.maxProducts === -1 ? "∞" : quota.plan.maxProducts} {en ? `products used (${quota.plan.name} plan)` : `produk terpakai (Paket ${quota.plan.name})`}
      </p>
      <NewProductForm tenants={tenants} categories={categories} action={createProductAction} />
    </div>
  );
}
