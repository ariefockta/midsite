ALTER TABLE public.subscription DROP CONSTRAINT IF EXISTS subscription_status_check;
ALTER TABLE public.subscription
  ADD CONSTRAINT subscription_status_check
  CHECK (status IN ('pending_payment', 'active', 'cancelled', 'past_due'));

NOTIFY pgrst, 'reload schema';
