-- Migration 012: Add UPDATE/DELETE dev policies for order + order_item
-- 
-- PostgREST uses anon role. Without UPDATE policy, PATCH operations
-- silently affect 0 rows (RLS blocks it). This is needed for:
-- - syncPaymentStatus (order status update after Midtrans payment)
-- - Order status transitions from admin
-- - Cancel/refund operations

-- Order: anon can UPDATE (dev mode)
DROP POLICY IF EXISTS order_dev_anon_update ON public."order";
CREATE POLICY order_dev_anon_update ON public."order"
  FOR UPDATE TO anon
  USING (true) WITH CHECK (true);

DROP POLICY IF EXISTS order_dev_anon_delete ON public."order";
CREATE POLICY order_dev_anon_delete ON public."order"
  FOR DELETE TO anon
  USING (true);

-- Order Item: anon can UPDATE/DELETE (dev mode)
DROP POLICY IF EXISTS order_item_dev_anon_update ON public.order_item;
CREATE POLICY order_item_dev_anon_update ON public.order_item
  FOR UPDATE TO anon
  USING (true) WITH CHECK (true);

DROP POLICY IF EXISTS order_item_dev_anon_delete ON public.order_item;
CREATE POLICY order_item_dev_anon_delete ON public.order_item
  FOR DELETE TO anon
  USING (true);
