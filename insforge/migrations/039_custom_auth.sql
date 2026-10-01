-- Migration 039: Custom Auth (replace Insforge Auth)
-- Tabel auth_user menyimpan credential merchant/staff login

CREATE TABLE IF NOT EXISTS public.auth_user (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  email text UNIQUE NOT NULL,
  password_hash text NOT NULL,
  email_verified boolean NOT NULL DEFAULT false,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

-- RLS dev: anon full access
ALTER TABLE public.auth_user ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS auth_user_anon_all ON public.auth_user;
CREATE POLICY auth_user_anon_all ON public.auth_user FOR ALL TO anon USING (true) WITH CHECK (true);

-- Update email_otp to not require insforge
-- (already exists, just ensure it has needed columns)
ALTER TABLE public.email_otp ADD COLUMN IF NOT EXISTS expires_at timestamptz DEFAULT (now() + interval '10 minutes');
