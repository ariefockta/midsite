-- Migration 011: Create voucher table + seed data

CREATE TABLE IF NOT EXISTS public.voucher (
  id              uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  tenant_id       uuid NOT NULL REFERENCES public.tenant(id) ON DELETE CASCADE,
  code            text NOT NULL,
  discount_type   text NOT NULL CHECK (discount_type IN ('percent','nominal')),
  discount_value  integer NOT NULL CHECK (discount_value > 0),
  min_purchase_idr integer NOT NULL DEFAULT 0,
  max_discount_idr integer,
  starts_at       timestamptz NOT NULL,
  ends_at         timestamptz NOT NULL,
  usage_limit     integer NOT NULL DEFAULT 1,
  usage_count     integer NOT NULL DEFAULT 0,
  created_at      timestamptz NOT NULL DEFAULT now(),
  CONSTRAINT voucher_code_unique_per_tenant UNIQUE (tenant_id, code)
);

ALTER TABLE public.voucher ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS voucher_dev_all ON public.voucher;
CREATE POLICY voucher_dev_all ON public.voucher FOR ALL TO anon, authenticated USING (true) WITH CHECK (true);

-- Seed voucher untuk tenant demo
DO $$
DECLARE
  v_tenant_id uuid;
BEGIN
  SELECT id INTO v_tenant_id FROM public.tenant WHERE subdomain = 'demo';
  IF v_tenant_id IS NULL THEN RETURN; END IF;

  IF NOT EXISTS (SELECT 1 FROM public.voucher WHERE tenant_id = v_tenant_id AND code = 'WELCOME10') THEN
    INSERT INTO public.voucher (tenant_id, code, discount_type, discount_value, min_purchase_idr, max_discount_idr, starts_at, ends_at, usage_limit, usage_count)
    VALUES (v_tenant_id, 'WELCOME10', 'percent', 10, 50000, 20000, '2024-01-01', '2027-12-31', 100, 0);
  END IF;

  IF NOT EXISTS (SELECT 1 FROM public.voucher WHERE tenant_id = v_tenant_id AND code = 'HEMAT15K') THEN
    INSERT INTO public.voucher (tenant_id, code, discount_type, discount_value, min_purchase_idr, max_discount_idr, starts_at, ends_at, usage_limit, usage_count)
    VALUES (v_tenant_id, 'HEMAT15K', 'nominal', 15000, 75000, NULL, '2024-01-01', '2027-12-31', 50, 0);
  END IF;
END $$;
