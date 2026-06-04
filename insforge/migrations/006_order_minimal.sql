-- Migration 006: Tabel order minimal (untuk demo realtime + checkout)
-- Skema lengkap akan disempurnakan di task berikutnya (status history, payment,
-- shipping_info dll). Untuk MVP frontend, ini cukup untuk render Daftar Order
-- dan trigger realtime ketika order baru masuk.

CREATE TABLE IF NOT EXISTS public."order" (
  id                       uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  tenant_id                uuid NOT NULL REFERENCES public.tenant(id) ON DELETE CASCADE,
  customer_email           text NOT NULL,
  customer_name            text NOT NULL DEFAULT '',
  status                   text NOT NULL DEFAULT 'pending_payment'
                             CHECK (status IN ('pending_payment','paid','packed','shipped','delivered','cancelled','refunded')),
  subtotal_idr             integer NOT NULL CHECK (subtotal_idr >= 0),
  voucher_discount_idr     integer NOT NULL DEFAULT 0 CHECK (voucher_discount_idr >= 0),
  shipping_cost_idr        integer NOT NULL DEFAULT 0 CHECK (shipping_cost_idr >= 0),
  total_idr                integer NOT NULL CHECK (total_idr >= 0),
  idempotency_key          text,
  payment_provider_token   text,
  payment_provider_url     text,
  payment_expires_at       timestamptz,
  metadata                 jsonb NOT NULL DEFAULT '{}'::jsonb,
  created_at               timestamptz NOT NULL DEFAULT now(),
  updated_at               timestamptz NOT NULL DEFAULT now(),
  CONSTRAINT order_total_consistency
    CHECK (total_idr = subtotal_idr - voucher_discount_idr + shipping_cost_idr)
);

CREATE UNIQUE INDEX IF NOT EXISTS order_idempotency_key_per_tenant
  ON public."order" (tenant_id, idempotency_key)
  WHERE idempotency_key IS NOT NULL;

CREATE INDEX IF NOT EXISTS order_tenant_status_created_idx
  ON public."order" (tenant_id, status, created_at DESC);

----------------------------------------------------------------
-- ORDER_ITEM
----------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.order_item (
  id              uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  tenant_id       uuid NOT NULL REFERENCES public.tenant(id) ON DELETE CASCADE,
  order_id        uuid NOT NULL REFERENCES public."order"(id) ON DELETE CASCADE,
  variant_id      uuid REFERENCES public.variant(id) ON DELETE SET NULL,
  sku             text NOT NULL,
  product_title   text NOT NULL,
  variant_title   text NOT NULL DEFAULT '',
  quantity        integer NOT NULL CHECK (quantity > 0),
  unit_price_idr  integer NOT NULL CHECK (unit_price_idr > 0),
  created_at      timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS order_item_order_idx ON public.order_item (order_id);

----------------------------------------------------------------
-- TRIGGERS
----------------------------------------------------------------
DROP TRIGGER IF EXISTS trg_order_tenant_immutable ON public."order";
CREATE TRIGGER trg_order_tenant_immutable
  BEFORE UPDATE ON public."order"
  FOR EACH ROW EXECUTE FUNCTION public.assert_tenant_id_immutable();

DROP TRIGGER IF EXISTS trg_order_item_tenant_immutable ON public.order_item;
CREATE TRIGGER trg_order_item_tenant_immutable
  BEFORE UPDATE ON public.order_item
  FOR EACH ROW EXECUTE FUNCTION public.assert_tenant_id_immutable();

----------------------------------------------------------------
-- RLS
----------------------------------------------------------------
ALTER TABLE public."order"     ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.order_item  ENABLE ROW LEVEL SECURITY;

-- Dev: anon allow read order milik tenant (untuk demo). Production: hanya
-- customer/staff dengan claim tenant_id.
DROP POLICY IF EXISTS order_dev_anon_read ON public."order";
CREATE POLICY order_dev_anon_read ON public."order"
  FOR SELECT TO anon
  USING (true);

DROP POLICY IF EXISTS order_item_dev_anon_read ON public.order_item;
CREATE POLICY order_item_dev_anon_read ON public.order_item
  FOR SELECT TO anon
  USING (true);

-- Anon dapat insert order (storefront checkout pakai anon JWT). Dev policy.
DROP POLICY IF EXISTS order_dev_anon_insert ON public."order";
CREATE POLICY order_dev_anon_insert ON public."order"
  FOR INSERT TO anon
  WITH CHECK (true);

DROP POLICY IF EXISTS order_item_dev_anon_insert ON public.order_item;
CREATE POLICY order_item_dev_anon_insert ON public.order_item
  FOR INSERT TO anon
  WITH CHECK (true);
