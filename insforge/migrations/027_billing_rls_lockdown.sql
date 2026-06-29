-- 027: Billing data is service-only. It must never be readable or writable by anon clients.

DROP POLICY IF EXISTS billing_transaction_anon_all ON public.billing_transaction;
DROP POLICY IF EXISTS invoice_anon_read ON public.invoice;

