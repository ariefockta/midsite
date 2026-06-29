-- Migration 033: Allow multiple support threads per tenant.
ALTER TABLE public.support_conversation
  ADD COLUMN IF NOT EXISTS subject text NOT NULL DEFAULT 'Bantuan Midsite';

ALTER TABLE public.support_conversation
  DROP CONSTRAINT IF EXISTS support_conversation_tenant_id_key;

CREATE INDEX IF NOT EXISTS support_conversation_tenant_updated_idx
  ON public.support_conversation (tenant_id, updated_at DESC);
