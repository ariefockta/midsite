ALTER TABLE public."order"
  ADD COLUMN IF NOT EXISTS voucher_code text NOT NULL DEFAULT '';

CREATE INDEX IF NOT EXISTS order_tenant_voucher_code_idx
  ON public."order" (tenant_id, voucher_code)
  WHERE voucher_code <> '';
