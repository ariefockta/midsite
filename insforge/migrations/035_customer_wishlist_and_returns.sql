CREATE TABLE IF NOT EXISTS public.customer_wishlist (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  tenant_id uuid NOT NULL REFERENCES public.tenant(id) ON DELETE CASCADE,
  customer_id uuid NOT NULL REFERENCES public.customer(id) ON DELETE CASCADE,
  product_slug text NOT NULL,
  product_title text NOT NULL DEFAULT '',
  image_url text,
  price_idr integer NOT NULL DEFAULT 0 CHECK (price_idr >= 0),
  created_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (tenant_id, customer_id, product_slug)
);

CREATE INDEX IF NOT EXISTS customer_wishlist_customer_idx
  ON public.customer_wishlist (tenant_id, customer_id, created_at DESC);

CREATE TABLE IF NOT EXISTS public.return_request (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  tenant_id uuid NOT NULL REFERENCES public.tenant(id) ON DELETE CASCADE,
  order_id uuid NOT NULL REFERENCES public."order"(id) ON DELETE CASCADE,
  customer_id uuid NOT NULL REFERENCES public.customer(id) ON DELETE CASCADE,
  reason text NOT NULL,
  details text NOT NULL DEFAULT '',
  status text NOT NULL DEFAULT 'requested'
    CHECK (status IN ('requested', 'approved', 'rejected', 'received', 'refunded', 'cancelled')),
  merchant_note text NOT NULL DEFAULT '',
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (order_id)
);

CREATE INDEX IF NOT EXISTS return_request_tenant_status_idx
  ON public.return_request (tenant_id, status, created_at DESC);

ALTER TABLE public.customer_wishlist ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.return_request ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS customer_wishlist_project_admin_all ON public.customer_wishlist;
CREATE POLICY customer_wishlist_project_admin_all ON public.customer_wishlist
  FOR ALL TO project_admin USING (true) WITH CHECK (true);

DROP POLICY IF EXISTS return_request_project_admin_all ON public.return_request;
CREATE POLICY return_request_project_admin_all ON public.return_request
  FOR ALL TO project_admin USING (true) WITH CHECK (true);
