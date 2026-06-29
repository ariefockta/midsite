-- 026: Production billing ledger, invoices, and subscription lifecycle hardening

ALTER TABLE public.subscription DROP CONSTRAINT IF EXISTS subscription_status_check;
ALTER TABLE public.subscription
  ADD CONSTRAINT subscription_status_check
  CHECK (status IN ('pending_payment', 'active', 'cancelled', 'past_due', 'expired'));

CREATE TABLE IF NOT EXISTS public.billing_transaction (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  tenant_id uuid NOT NULL REFERENCES public.tenant(id) ON DELETE CASCADE,
  subscription_id uuid REFERENCES public.subscription(id) ON DELETE SET NULL,
  external_order_id text NOT NULL UNIQUE,
  provider text NOT NULL DEFAULT 'midtrans',
  purpose text NOT NULL CHECK (purpose IN ('onboarding', 'upgrade', 'renewal')),
  target_plan_code text NOT NULL REFERENCES public.plan(code),
  amount_idr integer NOT NULL CHECK (amount_idr > 0),
  status text NOT NULL DEFAULT 'pending'
    CHECK (status IN ('pending', 'paid', 'failed', 'expired', 'cancelled', 'refunded')),
  provider_transaction_id text,
  provider_payment_type text,
  provider_status text,
  checkout_token text,
  checkout_url text,
  paid_at timestamptz,
  raw_payload jsonb NOT NULL DEFAULT '{}'::jsonb,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS billing_transaction_tenant_created_idx
  ON public.billing_transaction (tenant_id, created_at DESC);
CREATE INDEX IF NOT EXISTS billing_transaction_status_idx
  ON public.billing_transaction (status, created_at DESC);

CREATE TABLE IF NOT EXISTS public.invoice (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  tenant_id uuid NOT NULL REFERENCES public.tenant(id) ON DELETE CASCADE,
  subscription_id uuid REFERENCES public.subscription(id) ON DELETE SET NULL,
  billing_transaction_id uuid UNIQUE REFERENCES public.billing_transaction(id) ON DELETE SET NULL,
  invoice_number text NOT NULL UNIQUE,
  amount_idr integer NOT NULL CHECK (amount_idr >= 0),
  status text NOT NULL DEFAULT 'issued'
    CHECK (status IN ('issued', 'paid', 'void', 'refunded')),
  period_start date,
  period_end date,
  paid_at timestamptz,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS invoice_tenant_created_idx
  ON public.invoice (tenant_id, created_at DESC);

ALTER TABLE public.billing_transaction ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.invoice ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS billing_transaction_service_all ON public.billing_transaction;
CREATE POLICY billing_transaction_service_all ON public.billing_transaction
  FOR ALL TO project_admin USING (true) WITH CHECK (true);
DROP POLICY IF EXISTS billing_transaction_anon_all ON public.billing_transaction;
CREATE POLICY billing_transaction_anon_all ON public.billing_transaction
  FOR ALL TO anon USING (true) WITH CHECK (true);

DROP POLICY IF EXISTS invoice_service_all ON public.invoice;
CREATE POLICY invoice_service_all ON public.invoice
  FOR ALL TO project_admin USING (true) WITH CHECK (true);
DROP POLICY IF EXISTS invoice_anon_read ON public.invoice;
CREATE POLICY invoice_anon_read ON public.invoice
  FOR SELECT TO anon USING (true);

