-- Migration 001: Tenant, user_membership, plan, subscription
-- Lihat design.md bagian 9.1 (Tenant & Identity) dan 9.10 (Sample RLS Policies).
--
-- Catatan: Insforge sudah menyediakan tabel `auth.users` dan role
-- `anon`, `authenticated`, `project_admin`. Tabel domain di skema `public`
-- memakai `auth.users.id` sebagai FK untuk membership.

CREATE EXTENSION IF NOT EXISTS pgcrypto;

----------------------------------------------------------------
-- TENANT
----------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.tenant (
  id            uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  subdomain     text NOT NULL,
  name          text NOT NULL,
  status        text NOT NULL DEFAULT 'active'
                  CHECK (status IN ('active','scheduled_delete','deleted')),
  scheduled_delete_at timestamptz,
  created_at    timestamptz NOT NULL DEFAULT now(),
  updated_at    timestamptz NOT NULL DEFAULT now(),
  CONSTRAINT tenant_subdomain_unique UNIQUE (subdomain),
  CONSTRAINT tenant_subdomain_format CHECK (subdomain ~ '^[a-z0-9](?:[a-z0-9-]{1,28}[a-z0-9])?$')
);

----------------------------------------------------------------
-- PLAN (platform-level, tidak ber-tenant_id)
----------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.plan (
  code          text PRIMARY KEY CHECK (code IN ('starter','pro','business')),
  price_idr     integer NOT NULL CHECK (price_idr >= 0),
  quota_json    jsonb NOT NULL DEFAULT '{}'::jsonb,
  created_at    timestamptz NOT NULL DEFAULT now()
);

INSERT INTO public.plan (code, price_idr, quota_json) VALUES
  ('starter', 0,
    '{"max_products":3,"max_staff":1,"max_custom_domains":0,"advanced_analytics":false,"voucher":false,"multi_template":false,"export_csv":false,"chat_support":false,"priority_support":false,"whatsapp_support":false,"api_access":false,"white_label":false}'::jsonb),
  ('pro', 99000,
    '{"max_products":100,"max_staff":5,"max_custom_domains":1,"advanced_analytics":false,"voucher":true,"multi_template":true,"export_csv":true,"chat_support":true,"priority_support":false,"whatsapp_support":false,"api_access":false,"white_label":false}'::jsonb),
  ('business', 299000,
    '{"max_products":-1,"max_staff":-1,"max_custom_domains":5,"advanced_analytics":true,"voucher":true,"multi_template":true,"export_csv":true,"chat_support":true,"priority_support":true,"whatsapp_support":true,"api_access":true,"white_label":true}'::jsonb)
ON CONFLICT (code) DO NOTHING;

----------------------------------------------------------------
-- SUBSCRIPTION (1:1 dengan tenant)
----------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.subscription (
  id                       uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  tenant_id                uuid NOT NULL UNIQUE REFERENCES public.tenant(id) ON DELETE CASCADE,
  plan_code                text NOT NULL REFERENCES public.plan(code),
  status                   text NOT NULL DEFAULT 'active'
                             CHECK (status IN ('pending_payment','active','cancelled','past_due')),
  current_period_start     date,
  current_period_end       date,
  midtrans_subscription_id text,
  created_at               timestamptz NOT NULL DEFAULT now(),
  updated_at               timestamptz NOT NULL DEFAULT now()
);

----------------------------------------------------------------
-- USER_MEMBERSHIP
----------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.user_membership (
  id            uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  tenant_id     uuid NOT NULL REFERENCES public.tenant(id) ON DELETE CASCADE,
  user_id       uuid NOT NULL,  -- references auth.users(id), tetapi auth schema dikelola Insforge
  role          text NOT NULL CHECK (role IN ('owner','admin','staff')),
  status        text NOT NULL DEFAULT 'active'
                  CHECK (status IN ('active','invited','removed')),
  invited_until timestamptz,
  created_at    timestamptz NOT NULL DEFAULT now(),
  updated_at    timestamptz NOT NULL DEFAULT now(),
  CONSTRAINT user_membership_unique UNIQUE (tenant_id, user_id)
);

-- Tepat satu Owner aktif per tenant (Req 3.4).
CREATE UNIQUE INDEX IF NOT EXISTS user_membership_one_active_owner_per_tenant
  ON public.user_membership (tenant_id)
  WHERE role = 'owner' AND status = 'active';

----------------------------------------------------------------
-- Trigger: tenant_id immutable di seluruh tabel domain (Req 2.1)
----------------------------------------------------------------
CREATE OR REPLACE FUNCTION public.assert_tenant_id_immutable()
RETURNS TRIGGER AS $$
BEGIN
  IF NEW.tenant_id IS DISTINCT FROM OLD.tenant_id THEN
    RAISE EXCEPTION 'tenant_id is immutable (table %)', TG_TABLE_NAME
      USING ERRCODE = 'check_violation';
  END IF;
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

DROP TRIGGER IF EXISTS trg_subscription_tenant_immutable ON public.subscription;
CREATE TRIGGER trg_subscription_tenant_immutable
  BEFORE UPDATE ON public.subscription
  FOR EACH ROW EXECUTE FUNCTION public.assert_tenant_id_immutable();

DROP TRIGGER IF EXISTS trg_user_membership_tenant_immutable ON public.user_membership;
CREATE TRIGGER trg_user_membership_tenant_immutable
  BEFORE UPDATE ON public.user_membership
  FOR EACH ROW EXECUTE FUNCTION public.assert_tenant_id_immutable();

----------------------------------------------------------------
-- RLS Policies
----------------------------------------------------------------
ALTER TABLE public.tenant ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.subscription ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.user_membership ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.plan ENABLE ROW LEVEL SECURITY;

-- plan adalah platform-level: readable oleh semua authenticated/anon
DROP POLICY IF EXISTS plan_read_all ON public.plan;
CREATE POLICY plan_read_all ON public.plan
  FOR SELECT TO anon, authenticated USING (true);

-- tenant: pemilik dapat read tenant-nya sendiri; anon dapat read terbatas
-- (subdomain → resolusi tenant) — tetapi expose minimal melalui Function.
DROP POLICY IF EXISTS tenant_self_read ON public.tenant;
CREATE POLICY tenant_self_read ON public.tenant
  FOR SELECT TO authenticated
  USING (id = NULLIF(current_setting('request.jwt.claim.tenant_id', true), '')::uuid);

DROP POLICY IF EXISTS tenant_self_write ON public.tenant;
CREATE POLICY tenant_self_write ON public.tenant
  FOR UPDATE TO authenticated
  USING (
    id = NULLIF(current_setting('request.jwt.claim.tenant_id', true), '')::uuid
    AND NULLIF(current_setting('request.jwt.claim.role', true), '') IN ('owner','admin')
  )
  WITH CHECK (id = NULLIF(current_setting('request.jwt.claim.tenant_id', true), '')::uuid);

-- subscription
DROP POLICY IF EXISTS subscription_tenant_read ON public.subscription;
CREATE POLICY subscription_tenant_read ON public.subscription
  FOR SELECT TO authenticated
  USING (tenant_id = NULLIF(current_setting('request.jwt.claim.tenant_id', true), '')::uuid);

-- user_membership
DROP POLICY IF EXISTS user_membership_self ON public.user_membership;
CREATE POLICY user_membership_self ON public.user_membership
  FOR SELECT TO authenticated
  USING (
    tenant_id = NULLIF(current_setting('request.jwt.claim.tenant_id', true), '')::uuid
    AND user_id = NULLIF(current_setting('request.jwt.claim.sub', true), '')::uuid
  );

DROP POLICY IF EXISTS user_membership_admin_manage ON public.user_membership;
CREATE POLICY user_membership_admin_manage ON public.user_membership
  FOR ALL TO authenticated
  USING (
    tenant_id = NULLIF(current_setting('request.jwt.claim.tenant_id', true), '')::uuid
    AND NULLIF(current_setting('request.jwt.claim.role', true), '') IN ('owner','admin')
  )
  WITH CHECK (
    tenant_id = NULLIF(current_setting('request.jwt.claim.tenant_id', true), '')::uuid
  );
