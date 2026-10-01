import Link from "next/link";
import { adminListTenants } from "@/lib/insforge";
import { getLocale } from "@/lib/locale";
import { previewImportAction, confirmImportAction } from "./actions";
import ImportForm from "./form";

interface Props {
  searchParams: Promise<{ tenant?: string }>;
}

export default async function ImportProductsPage({ searchParams }: Props) {
  const sp = await searchParams;
  const locale = await getLocale();
  const en = locale === "en";
  const tenants = await adminListTenants();
  const activeTenant = tenants.find((t) => t.id === sp.tenant) ?? tenants[0] ?? null;

  if (!activeTenant) {
    return (
      <div>
        <h1 className="text-headline-md text-on-surface">{en ? "Import products" : "Impor produk"}</h1>
        <p className="mt-4 rounded-md border border-amber-300 bg-amber-50 p-4 text-sm text-amber-900">
          {en ? "No tenant found. Run the seed migration first." : "Belum ada tenant. Jalankan migrasi seed lebih dulu."}
        </p>
      </div>
    );
  }

  return (
    <div className="max-w-2xl">
      <div className="mb-6 flex items-center justify-between">
        <div>
          <h1 className="text-headline-md text-on-surface mb-1">
            {en ? "Import products from text" : "Impor produk dari teks"}
          </h1>
          <p className="text-body-md text-on-surface-variant">
            {en
              ? "Paste product text, let it be formatted, review, then create drafts."
              : "Tempel teks produk, biarkan diformat, tinjau, lalu buat sebagai draf."}
          </p>
        </div>
        <Link
          href="/products"
          className="text-body-md text-on-surface-variant hover:text-primary transition-colors"
        >
          {en ? "Back to products" : "Kembali ke produk"}
        </Link>
      </div>

      <ImportForm
        tenantId={activeTenant.id}
        en={en}
        previewAction={previewImportAction}
        confirmAction={confirmImportAction}
      />
    </div>
  );
}
