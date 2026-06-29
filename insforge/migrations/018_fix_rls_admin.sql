-- Fix RLS policies for admin operations (Issue 1 & 2)
-- Allow project_admin role (used by service JWT) to perform all operations on voucher and user_membership

DROP POLICY IF EXISTS voucher_project_admin ON public.voucher;
CREATE POLICY voucher_project_admin ON public.voucher FOR ALL TO project_admin USING (true) WITH CHECK (true);

DROP POLICY IF EXISTS user_membership_project_admin ON public.user_membership;
CREATE POLICY user_membership_project_admin ON public.user_membership FOR ALL TO project_admin USING (true) WITH CHECK (true);

-- Also ensure anon can operate on these tables (for dev without service key)
DROP POLICY IF EXISTS voucher_anon_all ON public.voucher;
CREATE POLICY voucher_anon_all ON public.voucher FOR ALL TO anon USING (true) WITH CHECK (true);

DROP POLICY IF EXISTS user_membership_anon_all ON public.user_membership;
CREATE POLICY user_membership_anon_all ON public.user_membership FOR ALL TO anon USING (true) WITH CHECK (true);
