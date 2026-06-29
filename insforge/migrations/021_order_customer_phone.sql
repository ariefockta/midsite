ALTER TABLE public."order"
  ADD COLUMN IF NOT EXISTS customer_phone text NOT NULL DEFAULT '';

CREATE INDEX IF NOT EXISTS idx_order_tenant_customer_phone
  ON public."order" (tenant_id, customer_phone);
