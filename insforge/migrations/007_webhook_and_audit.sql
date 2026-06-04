-- Migration 007: webhook_event + audit_log untuk webhook handler
-- Idempotent (IF NOT EXISTS)

CREATE TABLE IF NOT EXISTS public.webhook_event (
  id                  uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  provider            text NOT NULL,
  external_event_id   text NOT NULL,
  signature_status    text NOT NULL DEFAULT 'verified'
                        CHECK (signature_status IN ('verified','invalid')),
  raw_payload         jsonb NOT NULL DEFAULT '{}'::jsonb,
  processing_status   text NOT NULL DEFAULT 'received'
                        CHECK (processing_status IN ('received','processed','failed')),
  received_at         timestamptz NOT NULL DEFAULT now(),
  processed_at        timestamptz,
  CONSTRAINT webhook_event_external_id_unique UNIQUE (external_event_id)
);

CREATE INDEX IF NOT EXISTS webhook_event_provider_idx
  ON public.webhook_event (provider, received_at DESC);

CREATE TABLE IF NOT EXISTS public.audit_log (
  id              uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  tenant_id       uuid,
  actor_kind      text DEFAULT 'system'
                    CHECK (actor_kind IN ('user','customer','system','anonymous')),
  actor_id        uuid,
  action          text NOT NULL,
  resource_type   text,
  resource_id     text,
  before          jsonb,
  after           jsonb,
  ip_address      text,
  created_at      timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS audit_log_tenant_created_idx
  ON public.audit_log (tenant_id, created_at DESC);

-- RLS: webhook_event dan audit_log accessible by anon for webhook handler
-- (di production, ini harus dibatasi ke service role saja)
ALTER TABLE public.webhook_event ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.audit_log ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS webhook_event_dev_all ON public.webhook_event;
CREATE POLICY webhook_event_dev_all ON public.webhook_event
  FOR ALL TO anon, authenticated
  USING (true) WITH CHECK (true);

DROP POLICY IF EXISTS audit_log_dev_all ON public.audit_log;
CREATE POLICY audit_log_dev_all ON public.audit_log
  FOR ALL TO anon, authenticated
  USING (true) WITH CHECK (true);
