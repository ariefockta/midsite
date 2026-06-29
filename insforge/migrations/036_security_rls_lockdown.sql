-- Final production security lockdown.
-- All mutations and private reads are performed by trusted Next.js servers
-- with the project_admin service token. Public catalog reads remain anonymous.

BEGIN;

-- Customer identity and addresses must never be queryable directly as anon.
DROP POLICY IF EXISTS customer_anon_all ON public.customer;
DROP POLICY IF EXISTS customer_project_admin_all ON public.customer;
CREATE POLICY customer_project_admin_all ON public.customer
  FOR ALL TO project_admin USING (true) WITH CHECK (true);

DROP POLICY IF EXISTS address_anon_all ON public.address;
DROP POLICY IF EXISTS address_project_admin_all ON public.address;
CREATE POLICY address_project_admin_all ON public.address
  FOR ALL TO project_admin USING (true) WITH CHECK (true);

-- OTP records contain active authentication secrets.
DROP POLICY IF EXISTS email_otp_anon_all ON public.email_otp;
DROP POLICY IF EXISTS email_otp_project_admin_all ON public.email_otp;
CREATE POLICY email_otp_project_admin_all ON public.email_otp
  FOR ALL TO project_admin USING (true) WITH CHECK (true);

-- Membership and subscription data are operational, not storefront data.
DROP POLICY IF EXISTS user_membership_anon_all ON public.user_membership;
DROP POLICY IF EXISTS subscription_prod_anon ON public.subscription;

-- Voucher values may be read by the storefront, but only trusted servers mutate them.
DROP POLICY IF EXISTS voucher_anon_all ON public.voucher;

-- Orders and items are private. Guest access is mediated by signed cookies or
-- identity verification in the storefront server.
DROP POLICY IF EXISTS order_prod_anon_insert ON public."order";
DROP POLICY IF EXISTS order_prod_anon_read ON public."order";
DROP POLICY IF EXISTS order_prod_anon_update ON public."order";
DROP POLICY IF EXISTS order_item_prod_anon_insert ON public.order_item;
DROP POLICY IF EXISTS order_item_prod_anon_read ON public.order_item;

-- Payment events and logs are service-only.
DROP POLICY IF EXISTS webhook_event_prod_anon ON public.webhook_event;
DROP POLICY IF EXISTS audit_log_prod_write ON public.audit_log;
DROP POLICY IF EXISTS email_log_prod_write ON public.email_log;
DROP POLICY IF EXISTS email_log_prod_read ON public.email_log;

DROP POLICY IF EXISTS webhook_event_prod_service ON public.webhook_event;
CREATE POLICY webhook_event_prod_service ON public.webhook_event
  FOR ALL TO project_admin USING (true) WITH CHECK (true);

DROP POLICY IF EXISTS audit_log_prod_service ON public.audit_log;
CREATE POLICY audit_log_prod_service ON public.audit_log
  FOR ALL TO project_admin USING (true) WITH CHECK (true);

DROP POLICY IF EXISTS email_log_prod_service ON public.email_log;
CREATE POLICY email_log_prod_service ON public.email_log
  FOR ALL TO project_admin USING (true) WITH CHECK (true);

-- Customer chat is exposed only through authenticated/rate-limited app routes.
DROP POLICY IF EXISTS chat_conversation_anon_select ON public.chat_conversation;
DROP POLICY IF EXISTS chat_conversation_anon_insert ON public.chat_conversation;
DROP POLICY IF EXISTS chat_conversation_anon_update ON public.chat_conversation;
DROP POLICY IF EXISTS chat_message_anon_select ON public.chat_message;
DROP POLICY IF EXISTS chat_message_anon_insert ON public.chat_message;

DROP POLICY IF EXISTS chat_conversation_project_admin_all ON public.chat_conversation;
CREATE POLICY chat_conversation_project_admin_all ON public.chat_conversation
  FOR ALL TO project_admin USING (true) WITH CHECK (true);

DROP POLICY IF EXISTS chat_message_project_admin_all ON public.chat_message;
CREATE POLICY chat_message_project_admin_all ON public.chat_message
  FOR ALL TO project_admin USING (true) WITH CHECK (true);

-- Reviews can be submitted only after the server verifies a delivered order.
DROP POLICY IF EXISTS product_review_anon_insert ON public.product_review;

NOTIFY pgrst, 'reload schema';

COMMIT;
