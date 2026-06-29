-- 020: Customer auth table for storefront login/register
-- Stores customer credentials per tenant (NOT Insforge Auth — that's for merchants only)

CREATE TABLE IF NOT EXISTS public.customer (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  tenant_id uuid NOT NULL REFERENCES public.tenant(id) ON DELETE CASCADE,
  email text NOT NULL,
  password_hash text NOT NULL,
  name text NOT NULL DEFAULT '',
  phone text DEFAULT '',
  created_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE(tenant_id, email)
);

ALTER TABLE public.customer ENABLE ROW LEVEL SECURITY;

-- Allow anon role full access (PostgREST service-side calls)
DROP POLICY IF EXISTS customer_anon_all ON public.customer;
CREATE POLICY customer_anon_all ON public.customer FOR ALL TO anon USING (true) WITH CHECK (true);
