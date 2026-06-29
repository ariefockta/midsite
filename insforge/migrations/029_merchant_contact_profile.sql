-- Persist merchant member contact details in the public domain schema.
-- Auth remains the credential source; these columns are for operational views.
ALTER TABLE public.user_membership
  ADD COLUMN IF NOT EXISTS display_name text NOT NULL DEFAULT '',
  ADD COLUMN IF NOT EXISTS email text NOT NULL DEFAULT '',
  ADD COLUMN IF NOT EXISTS phone text NOT NULL DEFAULT '';

UPDATE public.user_membership membership
SET email = auth_user.email
FROM auth.users auth_user
WHERE auth_user.id = membership.user_id
  AND COALESCE(membership.email, '') = '';

UPDATE public.user_membership membership
SET phone = COALESCE(settings.content_json->'footer'->>'phone', '')
FROM public.theme_settings settings
WHERE settings.tenant_id = membership.tenant_id
  AND membership.role = 'owner'
  AND COALESCE(membership.phone, '') = '';

CREATE INDEX IF NOT EXISTS user_membership_email_idx
  ON public.user_membership (lower(email));

NOTIFY pgrst, 'reload schema';
