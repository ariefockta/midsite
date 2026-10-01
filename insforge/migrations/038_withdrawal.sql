-- Migration 038: Withdrawal / Disbursement table
-- Tracks merchant balance withdrawals from Midsite platform

CREATE TABLE IF NOT EXISTS public.withdrawal (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  tenant_id uuid NOT NULL REFERENCES public.tenant(id),
  amount_idr bigint NOT NULL CHECK (amount_idr >= 50000),
  bank_name text NOT NULL DEFAULT '',
  bank_account text NOT NULL DEFAULT '',
  bank_holder text NOT NULL DEFAULT '',
  status text NOT NULL DEFAULT 'pending' CHECK (status IN ('pending', 'processing', 'completed', 'rejected')),
  requested_at timestamptz NOT NULL DEFAULT now(),
  processed_at timestamptz,
  notes text DEFAULT '',
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

-- RLS: anon can read/write for dev
DROP POLICY IF EXISTS withdrawal_dev_anon_select ON public.withdrawal;
CREATE POLICY withdrawal_dev_anon_select ON public.withdrawal FOR SELECT TO anon USING (true);
DROP POLICY IF EXISTS withdrawal_dev_anon_insert ON public.withdrawal;
CREATE POLICY withdrawal_dev_anon_insert ON public.withdrawal FOR INSERT TO anon WITH CHECK (true);
DROP POLICY IF EXISTS withdrawal_dev_anon_update ON public.withdrawal;
CREATE POLICY withdrawal_dev_anon_update ON public.withdrawal FOR UPDATE TO anon USING (true) WITH CHECK (true);

ALTER TABLE public.withdrawal ENABLE ROW LEVEL SECURITY;

-- Also add bank info columns to tenant for merchant bank details
ALTER TABLE public.tenant
  ADD COLUMN IF NOT EXISTS bank_name text DEFAULT '',
  ADD COLUMN IF NOT EXISTS bank_account text DEFAULT '',
  ADD COLUMN IF NOT EXISTS bank_holder text DEFAULT '';
