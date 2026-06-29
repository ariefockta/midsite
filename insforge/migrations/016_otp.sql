CREATE TABLE IF NOT EXISTS public.email_otp (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  email text NOT NULL,
  code text NOT NULL,
  expires_at timestamptz NOT NULL,
  verified boolean NOT NULL DEFAULT false,
  created_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS email_otp_email_code_expires_at_idx
  ON public.email_otp (email, code, expires_at);
ALTER TABLE public.email_otp ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS email_otp_anon_all ON public.email_otp;
CREATE POLICY email_otp_anon_all ON public.email_otp FOR ALL TO anon USING (true) WITH CHECK (true);
