-- Migration 041: Fondasi skema untuk dua tipe toko baru: AFFILIATE dan DROPSHIP.
-- Keputusan desain (user): A1 + B1.
--   A1 -- store_type pada tenant: satu tenant adalah satu tipe toko.
--   B1 -- pakai ulang tabel `product` yang ada, tambah tabel pendukung per fitur.
-- Ini task fondasi DB-only; UI menyusul di task terpisah.
-- Idempotent, mengikuti pola 004_product_images.sql (immutability trigger, RLS,
-- storefront anon read + admin staff all, index, NOTIFY pgrst).

-- 1) tenant.store_type -- enum ter-check, tenant lama default 'ecommerce'.
ALTER TABLE public.tenant
  ADD COLUMN IF NOT EXISTS store_type text NOT NULL DEFAULT 'ecommerce'
    CHECK (store_type IN ('ecommerce','affiliate','dropship'));

COMMENT ON COLUMN public.tenant.store_type IS 'Tipe toko untuk tenant ini: ecommerce (default), affiliate, atau dropship. Satu tenant satu tipe (desain A1).';

-- 2) public.affiliate_link -- anak dari product; satu product bisa punya banyak
--    tombol afiliasi (marketplace + url), berurutan.
CREATE TABLE IF NOT EXISTS public.affiliate_link (
  id          uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  tenant_id   uuid NOT NULL REFERENCES public.tenant(id) ON DELETE CASCADE,
  product_id  uuid NOT NULL REFERENCES public.product(id) ON DELETE CASCADE,
  marketplace text NOT NULL
                CHECK (marketplace IN ('shopee','tokopedia','lazada','tiktok','other')),
  label       text NOT NULL DEFAULT '',
  url         text NOT NULL,
  icon        text DEFAULT '',
  order_index integer NOT NULL DEFAULT 0 CHECK (order_index BETWEEN 0 AND 99),
  created_at  timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS affiliate_link_product_idx
  ON public.affiliate_link (product_id, order_index);

DROP TRIGGER IF EXISTS trg_affiliate_link_tenant_immutable ON public.affiliate_link;
CREATE TRIGGER trg_affiliate_link_tenant_immutable
  BEFORE UPDATE ON public.affiliate_link
  FOR EACH ROW EXECUTE FUNCTION public.assert_tenant_id_immutable();

ALTER TABLE public.affiliate_link ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS affiliate_link_storefront_read ON public.affiliate_link;
CREATE POLICY affiliate_link_storefront_read ON public.affiliate_link
  FOR SELECT TO anon
  USING (
    tenant_id = NULLIF(current_setting('request.jwt.claim.storefront_tenant_id', true), '')::uuid
    AND product_id IN (SELECT id FROM public.product WHERE status = 'published')
  );

DROP POLICY IF EXISTS affiliate_link_admin_all ON public.affiliate_link;
CREATE POLICY affiliate_link_admin_all ON public.affiliate_link
  FOR ALL TO authenticated
  USING (
    tenant_id = NULLIF(current_setting('request.jwt.claim.tenant_id', true), '')::uuid
    AND NULLIF(current_setting('request.jwt.claim.actor_kind', true), '') = 'staff'
  )
  WITH CHECK (
    tenant_id = NULLIF(current_setting('request.jwt.claim.tenant_id', true), '')::uuid
  );

-- 3) public.product_section -- anak dari product; blok section full-page untuk
--    dropship (hero, deskripsi, CTA, dst.), berurutan.
CREATE TABLE IF NOT EXISTS public.product_section (
  id           uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  tenant_id    uuid NOT NULL REFERENCES public.tenant(id) ON DELETE CASCADE,
  product_id   uuid NOT NULL REFERENCES public.product(id) ON DELETE CASCADE,
  section_type text NOT NULL
                 CHECK (section_type IN ('hero','text','image','cta','features','faq','video')),
  heading      text DEFAULT '',
  body         text DEFAULT '',
  media_url    text DEFAULT '',
  cta_label    text DEFAULT '',
  cta_url      text DEFAULT '',
  config_json  jsonb NOT NULL DEFAULT '{}'::jsonb,
  order_index  integer NOT NULL DEFAULT 0 CHECK (order_index BETWEEN 0 AND 99),
  created_at   timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS product_section_product_idx
  ON public.product_section (product_id, order_index);

DROP TRIGGER IF EXISTS trg_product_section_tenant_immutable ON public.product_section;
CREATE TRIGGER trg_product_section_tenant_immutable
  BEFORE UPDATE ON public.product_section
  FOR EACH ROW EXECUTE FUNCTION public.assert_tenant_id_immutable();

ALTER TABLE public.product_section ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS product_section_storefront_read ON public.product_section;
CREATE POLICY product_section_storefront_read ON public.product_section
  FOR SELECT TO anon
  USING (
    tenant_id = NULLIF(current_setting('request.jwt.claim.storefront_tenant_id', true), '')::uuid
    AND product_id IN (SELECT id FROM public.product WHERE status = 'published')
  );

DROP POLICY IF EXISTS product_section_admin_all ON public.product_section;
CREATE POLICY product_section_admin_all ON public.product_section
  FOR ALL TO authenticated
  USING (
    tenant_id = NULLIF(current_setting('request.jwt.claim.tenant_id', true), '')::uuid
    AND NULLIF(current_setting('request.jwt.claim.actor_kind', true), '') = 'staff'
  )
  WITH CHECK (
    tenant_id = NULLIF(current_setting('request.jwt.claim.tenant_id', true), '')::uuid
  );

-- Muat ulang cache skema PostgREST agar tabel & kolom baru langsung tersedia.
NOTIFY pgrst, 'reload schema';
