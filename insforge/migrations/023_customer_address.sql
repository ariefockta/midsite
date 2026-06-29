-- 023: Customer saved addresses for storefront account management

CREATE TABLE IF NOT EXISTS public.address (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  tenant_id uuid NOT NULL REFERENCES public.tenant(id) ON DELETE CASCADE,
  customer_id uuid NOT NULL REFERENCES public.customer(id) ON DELETE CASCADE,
  recipient text NOT NULL DEFAULT '',
  phone text NOT NULL DEFAULT '',
  address_line text NOT NULL DEFAULT '',
  city text NOT NULL DEFAULT '',
  district text NOT NULL DEFAULT '',
  province text NOT NULL DEFAULT '',
  postal_code text NOT NULL DEFAULT '',
  is_primary boolean NOT NULL DEFAULT false,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS address_customer_idx
  ON public.address (tenant_id, customer_id, is_primary DESC, created_at DESC);

ALTER TABLE public.address ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS address_anon_all ON public.address;
CREATE POLICY address_anon_all ON public.address FOR ALL TO anon USING (true) WITH CHECK (true);
