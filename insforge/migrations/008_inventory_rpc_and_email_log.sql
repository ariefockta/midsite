-- Migration 008: RPC untuk inventory deduction + email_log table

-- Stored procedure: deduct inventory (Req 6.2)
-- Mengurangi stok variant. Gagal silently jika stok tidak cukup (MVP).
-- Full atomic version akan pakai Insforge Function dengan SELECT FOR UPDATE.
CREATE OR REPLACE FUNCTION public.deduct_inventory(
  p_variant_id uuid,
  p_quantity integer
) RETURNS void AS $$
BEGIN
  UPDATE public.inventory
  SET quantity = quantity - p_quantity,
      updated_at = now()
  WHERE variant_id = p_variant_id
    AND quantity >= p_quantity;
END;
$$ LANGUAGE plpgsql;

-- Stored procedure: restore inventory (Req 6.4 — on cancel)
CREATE OR REPLACE FUNCTION public.restore_inventory(
  p_variant_id uuid,
  p_quantity integer
) RETURNS void AS $$
BEGIN
  UPDATE public.inventory
  SET quantity = quantity + p_quantity,
      updated_at = now()
  WHERE variant_id = p_variant_id;
END;
$$ LANGUAGE plpgsql;

-- Email log table (Req 17.6)
CREATE TABLE IF NOT EXISTS public.email_log (
  id          uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  tenant_id   uuid,
  order_id    uuid,
  email_type  text NOT NULL,
  recipient   text NOT NULL,
  status      text NOT NULL DEFAULT 'sent'
                CHECK (status IN ('sent','failed','bounced')),
  sent_at     timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS email_log_order_idx ON public.email_log (order_id);

-- RLS: email_log accessible for dev
ALTER TABLE public.email_log ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS email_log_dev_all ON public.email_log;
CREATE POLICY email_log_dev_all ON public.email_log
  FOR ALL TO anon, authenticated
  USING (true) WITH CHECK (true);

-- Grant execute on RPC to anon (for checkout without auth)
GRANT EXECUTE ON FUNCTION public.deduct_inventory TO anon, authenticated;
GRANT EXECUTE ON FUNCTION public.restore_inventory TO anon, authenticated;
