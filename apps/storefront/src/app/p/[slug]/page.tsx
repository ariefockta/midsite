import { getTenantFromHeaders } from "@/lib/tenant";
import { fetchTenantBySubdomain, getProductBySlug } from "@/lib/insforge";
import { StorefrontHeader } from "@/components/storefront-header";
import { StorefrontFooter } from "@/components/storefront-footer";
import { AddToCartForm } from "@/components/add-to-cart-form";
import { formatRupiah } from "@/lib/utils";
import Link from "next/link";
import { notFound } from "next/navigation";

interface Props {
  params: Promise<{ slug: string }>;
}

export default async function ProductPage({ params }: Props) {
  const { slug } = await params;
  const { tenantId, subdomain } = await getTenantFromHeaders();
  if (!tenantId || !subdomain) notFound();

  const tenant = await fetchTenantBySubdomain(subdomain);
  if (!tenant) notFound();

  const product = await getProductBySlug(tenant.id, slug);
  if (!product) notFound();

  return (
    <>
      <StorefrontHeader tenantId={tenant.id} tenantName={tenant.name} />
      <main className="flex-grow bg-surface">
        <div className="max-w-container mx-auto px-margin-mobile md:px-margin-desktop py-8 md:py-10">
          {/* Breadcrumbs */}
          <nav className="flex items-center gap-2 text-on-surface-variant font-label text-label-sm mb-8">
            <Link href="/" className="hover:text-primary transition-colors">Home</Link>
            <span className="material-symbols-outlined text-[16px]">chevron_right</span>
            <span className="text-on-surface font-medium">{product.title}</span>
          </nav>

          {/* Product Grid */}
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-16">
            {/* Image Gallery */}
            <div className="lg:col-span-7 flex flex-col gap-4">
              <div className="w-full aspect-[4/3] rounded-2xl overflow-hidden bg-surface-container-lowest border border-outline-variant shadow-card relative group">
                <div className="w-full h-full bg-gradient-to-br from-surface-container-low to-surface-container-high flex items-center justify-center">
                  <span className="material-symbols-outlined text-[80px] text-outline-variant/40">
                    image
                  </span>
                </div>
                {/* In Stock badge */}
                <div className="absolute top-4 left-4 bg-surface-container-lowest/90 backdrop-blur-sm border border-outline-variant px-3 py-1.5 rounded-full shadow-sm flex items-center gap-1.5">
                  <span className="w-2 h-2 rounded-full bg-tertiary" />
                  <span className="font-label text-label-sm text-on-surface font-semibold uppercase tracking-wider">
                    In Stock
                  </span>
                </div>
              </div>
            </div>

            {/* Product Info */}
            <div className="lg:col-span-5 flex flex-col pt-2 lg:pt-0">
              <h1 className="text-display-lg-mobile lg:text-headline-md text-on-surface mb-3">
                {product.title}
              </h1>

              {product.variants.length > 0 && (
                <div className="flex items-baseline gap-4 mb-6">
                  <span className="text-headline-md text-secondary font-bold">
                    {formatRupiah(Math.min(...product.variants.map((v) => v.price_idr)))}
                  </span>
                </div>
              )}

              <p className="text-body-lg text-on-surface-variant mb-8 leading-relaxed">
                {product.description || "Deskripsi produk belum tersedia."}
              </p>

              <div className="h-px w-full bg-outline-variant/50 mb-8" />

              {/* Add to Cart */}
              <AddToCartForm
                tenantId={tenant.id}
                productSlug={product.slug}
                productTitle={product.title}
                variants={product.variants}
              />

              {/* Trust badges */}
              <div className="mt-8 grid grid-cols-3 gap-4">
                <div className="flex flex-col items-center gap-2 text-center">
                  <span className="material-symbols-outlined text-primary text-[24px]">
                    local_shipping
                  </span>
                  <span className="font-label text-label-sm text-on-surface-variant">
                    Free Shipping
                  </span>
                </div>
                <div className="flex flex-col items-center gap-2 text-center">
                  <span className="material-symbols-outlined text-primary text-[24px]">
                    verified_user
                  </span>
                  <span className="font-label text-label-sm text-on-surface-variant">
                    Garansi Resmi
                  </span>
                </div>
                <div className="flex flex-col items-center gap-2 text-center">
                  <span className="material-symbols-outlined text-primary text-[24px]">
                    autorenew
                  </span>
                  <span className="font-label text-label-sm text-on-surface-variant">
                    30 Hari Retur
                  </span>
                </div>
              </div>
            </div>
          </div>
        </div>
      </main>
      <StorefrontFooter tenantName={tenant.name} />
    </>
  );
}
