-- Migration 002: Catalog minimal untuk MVP frontend
-- Hanya product dan variant. Inventory, image, translation menyusul.
-- Lihat design.md bagian 9.2.

----------------------------------------------------------------
-- CATEGORY
----------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.category (
  id          uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  tenant_id   uuid NOT NULL REFERENCES public.tenant(id) ON DELETE CASCADE,
  slug        text NOT NULL,
  name        text NOT NULL,
  created_at  timestamptz NOT NULL DEFAULT now(),
  updated_at  timestamptz NOT NULL DEFAULT now(),
  CONSTRAINT category_slug_unique_per_tenant UNIQUE (tenant_id, slug)
);

----------------------------------------------------------------
-- PRODUCT
----------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.product (
  id              uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  tenant_id       uuid NOT NULL REFERENCES public.tenant(id) ON DELETE CASCADE,
  category_id     uuid REFERENCES public.category(id) ON DELETE SET NULL,
  slug            text NOT NULL,
  title           text NOT NULL CHECK (length(title) BETWEEN 1 AND 200),
  description     text DEFAULT '',
  status          text NOT NULL DEFAULT 'draft'
                    CHECK (status IN ('draft','published')),
  default_locale  text NOT NULL DEFAULT 'id'
                    CHECK (default_locale IN ('id','en')),
  published_at    timestamptz,
  created_at      timestamptz NOT NULL DEFAULT now(),
  updated_at      timestamptz NOT NULL DEFAULT now(),
  CONSTRAINT product_slug_unique_per_tenant UNIQUE (tenant_id, slug)
);

CREATE INDEX IF NOT EXISTS product_tenant_status_idx
  ON public.product (tenant_id, status, published_at DESC);

----------------------------------------------------------------
-- VARIANT
----------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.variant (
  id                 uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  tenant_id          uuid NOT NULL REFERENCES public.tenant(id) ON DELETE CASCADE,
  product_id         uuid NOT NULL REFERENCES public.product(id) ON DELETE CASCADE,
  sku                text NOT NULL,
  title              text NOT NULL DEFAULT '',
  price_idr          integer NOT NULL CHECK (price_idr > 0),
  backorder_enabled  boolean NOT NULL DEFAULT false,
  created_at         timestamptz NOT NULL DEFAULT now(),
  updated_at         timestamptz NOT NULL DEFAULT now(),
  CONSTRAINT variant_sku_unique_per_tenant UNIQUE (tenant_id, sku)
);

CREATE INDEX IF NOT EXISTS variant_product_idx ON public.variant (product_id);

----------------------------------------------------------------
-- INVENTORY (sederhana, satu lokasi per tenant untuk MVP)
----------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.inventory (
  id                  uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  tenant_id           uuid NOT NULL REFERENCES public.tenant(id) ON DELETE CASCADE,
  variant_id          uuid NOT NULL REFERENCES public.variant(id) ON DELETE CASCADE,
  quantity            integer NOT NULL DEFAULT 0 CHECK (quantity >= 0),
  low_stock_threshold integer NOT NULL DEFAULT 0 CHECK (low_stock_threshold >= 0),
  created_at          timestamptz NOT NULL DEFAULT now(),
  updated_at          timestamptz NOT NULL DEFAULT now(),
  CONSTRAINT inventory_unique_per_tenant_variant UNIQUE (tenant_id, variant_id)
);

----------------------------------------------------------------
-- Trigger immutability tenant_id
----------------------------------------------------------------
DROP TRIGGER IF EXISTS trg_category_tenant_immutable ON public.category;
CREATE TRIGGER trg_category_tenant_immutable
  BEFORE UPDATE ON public.category
  FOR EACH ROW EXECUTE FUNCTION public.assert_tenant_id_immutable();

DROP TRIGGER IF EXISTS trg_product_tenant_immutable ON public.product;
CREATE TRIGGER trg_product_tenant_immutable
  BEFORE UPDATE ON public.product
  FOR EACH ROW EXECUTE FUNCTION public.assert_tenant_id_immutable();

DROP TRIGGER IF EXISTS trg_variant_tenant_immutable ON public.variant;
CREATE TRIGGER trg_variant_tenant_immutable
  BEFORE UPDATE ON public.variant
  FOR EACH ROW EXECUTE FUNCTION public.assert_tenant_id_immutable();

DROP TRIGGER IF EXISTS trg_inventory_tenant_immutable ON public.inventory;
CREATE TRIGGER trg_inventory_tenant_immutable
  BEFORE UPDATE ON public.inventory
  FOR EACH ROW EXECUTE FUNCTION public.assert_tenant_id_immutable();

----------------------------------------------------------------
-- RLS Policies
----------------------------------------------------------------
ALTER TABLE public.category  ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.product   ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.variant   ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.inventory ENABLE ROW LEVEL SECURITY;

-- Helper inline expression dipakai di setiap policy.
-- request.jwt.claim.tenant_id berasal dari custom claim JWT Insforge.

-- ============ category ============
DROP POLICY IF EXISTS category_storefront_public_read ON public.category;
CREATE POLICY category_storefront_public_read ON public.category
  FOR SELECT TO anon
  USING (
    tenant_id = NULLIF(current_setting('request.jwt.claim.storefront_tenant_id', true), '')::uuid
  );

DROP POLICY IF EXISTS category_admin_all ON public.category;
CREATE POLICY category_admin_all ON public.category
  FOR ALL TO authenticated
  USING (tenant_id = NULLIF(current_setting('request.jwt.claim.tenant_id', true), '')::uuid)
  WITH CHECK (tenant_id = NULLIF(current_setting('request.jwt.claim.tenant_id', true), '')::uuid);

-- ============ product ============
DROP POLICY IF EXISTS product_storefront_public_read ON public.product;
CREATE POLICY product_storefront_public_read ON public.product
  FOR SELECT TO anon
  USING (
    status = 'published'
    AND tenant_id = NULLIF(current_setting('request.jwt.claim.storefront_tenant_id', true), '')::uuid
  );

DROP POLICY IF EXISTS product_customer_read ON public.product;
CREATE POLICY product_customer_read ON public.product
  FOR SELECT TO authenticated
  USING (
    status = 'published'
    AND tenant_id = NULLIF(current_setting('request.jwt.claim.tenant_id', true), '')::uuid
    AND NULLIF(current_setting('request.jwt.claim.actor_kind', true), '') = 'customer'
  );

DROP POLICY IF EXISTS product_admin_all ON public.product;
CREATE POLICY product_admin_all ON public.product
  FOR ALL TO authenticated
  USING (
    tenant_id = NULLIF(current_setting('request.jwt.claim.tenant_id', true), '')::uuid
    AND NULLIF(current_setting('request.jwt.claim.actor_kind', true), '') = 'staff'
  )
  WITH CHECK (
    tenant_id = NULLIF(current_setting('request.jwt.claim.tenant_id', true), '')::uuid
    AND NULLIF(current_setting('request.jwt.claim.actor_kind', true), '') = 'staff'
  );

-- ============ variant ============
DROP POLICY IF EXISTS variant_storefront_public_read ON public.variant;
CREATE POLICY variant_storefront_public_read ON public.variant
  FOR SELECT TO anon
  USING (
    tenant_id = NULLIF(current_setting('request.jwt.claim.storefront_tenant_id', true), '')::uuid
    AND product_id IN (SELECT id FROM public.product WHERE status = 'published')
  );

DROP POLICY IF EXISTS variant_admin_all ON public.variant;
CREATE POLICY variant_admin_all ON public.variant
  FOR ALL TO authenticated
  USING (
    tenant_id = NULLIF(current_setting('request.jwt.claim.tenant_id', true), '')::uuid
    AND NULLIF(current_setting('request.jwt.claim.actor_kind', true), '') = 'staff'
  )
  WITH CHECK (
    tenant_id = NULLIF(current_setting('request.jwt.claim.tenant_id', true), '')::uuid
  );

-- ============ inventory ============
DROP POLICY IF EXISTS inventory_admin_all ON public.inventory;
CREATE POLICY inventory_admin_all ON public.inventory
  FOR ALL TO authenticated
  USING (
    tenant_id = NULLIF(current_setting('request.jwt.claim.tenant_id', true), '')::uuid
    AND NULLIF(current_setting('request.jwt.claim.actor_kind', true), '') = 'staff'
  )
  WITH CHECK (
    tenant_id = NULLIF(current_setting('request.jwt.claim.tenant_id', true), '')::uuid
  );
