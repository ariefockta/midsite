-- 024: Custom domains and verified customer product reviews

CREATE TABLE IF NOT EXISTS public.custom_domain (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  tenant_id uuid NOT NULL REFERENCES public.tenant(id) ON DELETE CASCADE,
  host text NOT NULL,
  status text NOT NULL DEFAULT 'pending_dns'
    CHECK (status IN ('pending_dns', 'active', 'failed')),
  verification_token text NOT NULL DEFAULT encode(gen_random_bytes(16), 'hex'),
  verified_at timestamptz,
  created_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE(host)
);

CREATE INDEX IF NOT EXISTS custom_domain_tenant_idx
  ON public.custom_domain (tenant_id, created_at DESC);

ALTER TABLE public.custom_domain ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS custom_domain_anon_read ON public.custom_domain;
CREATE POLICY custom_domain_anon_read ON public.custom_domain
  FOR SELECT TO anon USING (status = 'active');

DROP POLICY IF EXISTS custom_domain_service_all ON public.custom_domain;
CREATE POLICY custom_domain_service_all ON public.custom_domain
  FOR ALL TO project_admin USING (true) WITH CHECK (true);

CREATE TABLE IF NOT EXISTS public.product_review (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  tenant_id uuid NOT NULL REFERENCES public.tenant(id) ON DELETE CASCADE,
  product_id uuid NOT NULL REFERENCES public.product(id) ON DELETE CASCADE,
  customer_id uuid NOT NULL REFERENCES public.customer(id) ON DELETE CASCADE,
  order_id uuid NOT NULL REFERENCES public."order"(id) ON DELETE CASCADE,
  rating integer NOT NULL CHECK (rating BETWEEN 1 AND 5),
  title text NOT NULL DEFAULT '',
  comment text NOT NULL DEFAULT '',
  status text NOT NULL DEFAULT 'published'
    CHECK (status IN ('published', 'hidden')),
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE(product_id, customer_id)
);

CREATE INDEX IF NOT EXISTS product_review_product_idx
  ON public.product_review (tenant_id, product_id, status, created_at DESC);

ALTER TABLE public.product_review ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS product_review_anon_read ON public.product_review;
CREATE POLICY product_review_anon_read ON public.product_review
  FOR SELECT TO anon USING (status = 'published');

DROP POLICY IF EXISTS product_review_anon_insert ON public.product_review;
CREATE POLICY product_review_anon_insert ON public.product_review
  FOR INSERT TO anon WITH CHECK (true);

DROP POLICY IF EXISTS product_review_service_all ON public.product_review;
CREATE POLICY product_review_service_all ON public.product_review
  FOR ALL TO project_admin USING (true) WITH CHECK (true);
