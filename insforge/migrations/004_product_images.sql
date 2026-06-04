-- Migration 004: Tabel product_image untuk media produk yang di-upload via
-- Insforge Storage. RLS mengikuti pola product (storefront read public,
-- admin tenant CRUD).

CREATE TABLE IF NOT EXISTS public.product_image (
  id          uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  tenant_id   uuid NOT NULL REFERENCES public.tenant(id) ON DELETE CASCADE,
  product_id  uuid NOT NULL REFERENCES public.product(id) ON DELETE CASCADE,
  bucket      text NOT NULL,
  object_path text NOT NULL,
  public_url  text NOT NULL,
  alt_text    text DEFAULT '',
  order_index integer NOT NULL DEFAULT 0 CHECK (order_index BETWEEN 0 AND 99),
  created_at  timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS product_image_product_idx
  ON public.product_image (product_id, order_index);

DROP TRIGGER IF EXISTS trg_product_image_tenant_immutable ON public.product_image;
CREATE TRIGGER trg_product_image_tenant_immutable
  BEFORE UPDATE ON public.product_image
  FOR EACH ROW EXECUTE FUNCTION public.assert_tenant_id_immutable();

ALTER TABLE public.product_image ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS product_image_storefront_read ON public.product_image;
CREATE POLICY product_image_storefront_read ON public.product_image
  FOR SELECT TO anon
  USING (
    tenant_id = NULLIF(current_setting('request.jwt.claim.storefront_tenant_id', true), '')::uuid
    AND product_id IN (SELECT id FROM public.product WHERE status = 'published')
  );

DROP POLICY IF EXISTS product_image_admin_all ON public.product_image;
CREATE POLICY product_image_admin_all ON public.product_image
  FOR ALL TO authenticated
  USING (
    tenant_id = NULLIF(current_setting('request.jwt.claim.tenant_id', true), '')::uuid
    AND NULLIF(current_setting('request.jwt.claim.actor_kind', true), '') = 'staff'
  )
  WITH CHECK (
    tenant_id = NULLIF(current_setting('request.jwt.claim.tenant_id', true), '')::uuid
  );
