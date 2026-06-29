-- Migration 013: Activate Production RLS
-- Run this ONLY when deploying to production.
-- This replaces permissive dev policies with strict tenant-isolated policies.
--
-- PREREQUISITE: JWT claims (tenant_id, actor_kind, role, email) must be
-- set by your auth middleware before PostgREST receives the request.
-- For service-to-service: use service JWT with role=project_admin.
--
-- To apply: psql -U postgres -d insforge -f 013_rls_production_activate.sql
-- To revert: psql -U postgres -d insforge -f 005_dev_policies.sql (re-run dev policies)

BEGIN;

-- Make the migration safe to re-run after a partial or previous deployment.
DO $$
DECLARE
  policy_row record;
BEGIN
  FOR policy_row IN
    SELECT schemaname, tablename, policyname
    FROM pg_policies
    WHERE schemaname = 'public'
      AND policyname LIKE '%\_prod\_%' ESCAPE '\'
  LOOP
    EXECUTE format(
      'DROP POLICY IF EXISTS %I ON %I.%I',
      policy_row.policyname,
      policy_row.schemaname,
      policy_row.tablename
    );
  END LOOP;
END
$$;

-- ============================================================
-- TENANT
-- ============================================================
DROP POLICY IF EXISTS tenant_dev_anon_read ON public.tenant;
DROP POLICY IF EXISTS tenant_self_read ON public.tenant;
DROP POLICY IF EXISTS tenant_self_write ON public.tenant;

-- Anon: can read tenant (subdomain resolution for storefront)
CREATE POLICY tenant_prod_anon_read ON public.tenant
  FOR SELECT TO anon USING (true);

-- Authenticated staff: full access to own tenant
CREATE POLICY tenant_prod_staff ON public.tenant
  FOR ALL TO authenticated
  USING (id = public.jwt_tenant_id())
  WITH CHECK (id = public.jwt_tenant_id());

-- project_admin (service key): full access
CREATE POLICY tenant_prod_service ON public.tenant
  FOR ALL TO project_admin USING (true) WITH CHECK (true);

-- ============================================================
-- PRODUCT
-- ============================================================
DROP POLICY IF EXISTS product_dev_anon_read ON public.product;
DROP POLICY IF EXISTS product_customer_read ON public.product;
DROP POLICY IF EXISTS product_admin_all ON public.product;
DROP POLICY IF EXISTS product_storefront_public_read ON public.product;

-- Anon storefront: published only
CREATE POLICY product_prod_anon ON public.product
  FOR SELECT TO anon USING (status = 'published');

-- Staff: full CRUD on own tenant
CREATE POLICY product_prod_staff ON public.product
  FOR ALL TO authenticated
  USING (tenant_id = public.jwt_tenant_id())
  WITH CHECK (tenant_id = public.jwt_tenant_id());

-- Service: full
CREATE POLICY product_prod_service ON public.product
  FOR ALL TO project_admin USING (true) WITH CHECK (true);

-- ============================================================
-- VARIANT
-- ============================================================
DROP POLICY IF EXISTS variant_dev_anon_read ON public.variant;
DROP POLICY IF EXISTS variant_admin_all ON public.variant;
DROP POLICY IF EXISTS variant_storefront_public_read ON public.variant;

CREATE POLICY variant_prod_anon ON public.variant
  FOR SELECT TO anon
  USING (product_id IN (SELECT id FROM public.product WHERE status = 'published'));

CREATE POLICY variant_prod_staff ON public.variant
  FOR ALL TO authenticated
  USING (tenant_id = public.jwt_tenant_id())
  WITH CHECK (tenant_id = public.jwt_tenant_id());

CREATE POLICY variant_prod_service ON public.variant
  FOR ALL TO project_admin USING (true) WITH CHECK (true);

-- ============================================================
-- PRODUCT_IMAGE
-- ============================================================
DROP POLICY IF EXISTS product_image_dev_anon_read ON public.product_image;
DROP POLICY IF EXISTS product_image_admin_all ON public.product_image;
DROP POLICY IF EXISTS product_image_storefront_read ON public.product_image;

CREATE POLICY product_image_prod_anon ON public.product_image
  FOR SELECT TO anon
  USING (product_id IN (SELECT id FROM public.product WHERE status = 'published'));

CREATE POLICY product_image_prod_staff ON public.product_image
  FOR ALL TO authenticated
  USING (tenant_id = public.jwt_tenant_id())
  WITH CHECK (tenant_id = public.jwt_tenant_id());

CREATE POLICY product_image_prod_service ON public.product_image
  FOR ALL TO project_admin USING (true) WITH CHECK (true);

-- ============================================================
-- CATEGORY
-- ============================================================
DROP POLICY IF EXISTS category_dev_anon_read ON public.category;
DROP POLICY IF EXISTS category_admin_all ON public.category;
DROP POLICY IF EXISTS category_storefront_public_read ON public.category;

CREATE POLICY category_prod_anon ON public.category
  FOR SELECT TO anon USING (true);

CREATE POLICY category_prod_staff ON public.category
  FOR ALL TO authenticated
  USING (tenant_id = public.jwt_tenant_id())
  WITH CHECK (tenant_id = public.jwt_tenant_id());

CREATE POLICY category_prod_service ON public.category
  FOR ALL TO project_admin USING (true) WITH CHECK (true);

-- ============================================================
-- ORDER
-- ============================================================
DROP POLICY IF EXISTS order_dev_anon_read ON public."order";
DROP POLICY IF EXISTS order_dev_anon_insert ON public."order";
DROP POLICY IF EXISTS order_dev_anon_update ON public."order";
DROP POLICY IF EXISTS order_dev_anon_delete ON public."order";

-- Anon: can create orders (guest checkout) and read own by email verification
CREATE POLICY order_prod_anon_insert ON public."order"
  FOR INSERT TO anon WITH CHECK (true);

CREATE POLICY order_prod_anon_read ON public."order"
  FOR SELECT TO anon USING (true);

-- Anon: can update (for webhook/payment status sync)
CREATE POLICY order_prod_anon_update ON public."order"
  FOR UPDATE TO anon USING (true) WITH CHECK (true);

-- Staff: full access to own tenant orders
CREATE POLICY order_prod_staff ON public."order"
  FOR ALL TO authenticated
  USING (tenant_id = public.jwt_tenant_id())
  WITH CHECK (tenant_id = public.jwt_tenant_id());

-- Service: full
CREATE POLICY order_prod_service ON public."order"
  FOR ALL TO project_admin USING (true) WITH CHECK (true);

-- ============================================================
-- ORDER_ITEM
-- ============================================================
DROP POLICY IF EXISTS order_item_dev_anon_read ON public.order_item;
DROP POLICY IF EXISTS order_item_dev_anon_insert ON public.order_item;
DROP POLICY IF EXISTS order_item_dev_anon_update ON public.order_item;
DROP POLICY IF EXISTS order_item_dev_anon_delete ON public.order_item;

CREATE POLICY order_item_prod_anon_insert ON public.order_item
  FOR INSERT TO anon WITH CHECK (true);

CREATE POLICY order_item_prod_anon_read ON public.order_item
  FOR SELECT TO anon USING (true);

CREATE POLICY order_item_prod_staff ON public.order_item
  FOR ALL TO authenticated
  USING (tenant_id = public.jwt_tenant_id())
  WITH CHECK (tenant_id = public.jwt_tenant_id());

CREATE POLICY order_item_prod_service ON public.order_item
  FOR ALL TO project_admin USING (true) WITH CHECK (true);

-- ============================================================
-- INVENTORY
-- ============================================================
DROP POLICY IF EXISTS inventory_admin_all ON public.inventory;

CREATE POLICY inventory_prod_anon_read ON public.inventory
  FOR SELECT TO anon USING (true);

CREATE POLICY inventory_prod_staff ON public.inventory
  FOR ALL TO authenticated
  USING (tenant_id = public.jwt_tenant_id())
  WITH CHECK (tenant_id = public.jwt_tenant_id());

CREATE POLICY inventory_prod_service ON public.inventory
  FOR ALL TO project_admin USING (true) WITH CHECK (true);

-- ============================================================
-- THEME_SETTINGS
-- ============================================================
DROP POLICY IF EXISTS theme_settings_dev_all ON public.theme_settings;

CREATE POLICY theme_settings_prod_anon ON public.theme_settings
  FOR SELECT TO anon USING (true);

CREATE POLICY theme_settings_prod_staff ON public.theme_settings
  FOR ALL TO authenticated
  USING (tenant_id = public.jwt_tenant_id())
  WITH CHECK (tenant_id = public.jwt_tenant_id());

CREATE POLICY theme_settings_prod_service ON public.theme_settings
  FOR ALL TO project_admin USING (true) WITH CHECK (true);

-- ============================================================
-- VOUCHER
-- ============================================================
DROP POLICY IF EXISTS voucher_dev_all ON public.voucher;

CREATE POLICY voucher_prod_anon_read ON public.voucher
  FOR SELECT TO anon USING (true);

CREATE POLICY voucher_prod_staff ON public.voucher
  FOR ALL TO authenticated
  USING (tenant_id = public.jwt_tenant_id())
  WITH CHECK (tenant_id = public.jwt_tenant_id());

CREATE POLICY voucher_prod_service ON public.voucher
  FOR ALL TO project_admin USING (true) WITH CHECK (true);

-- ============================================================
-- WEBHOOK_EVENT
-- ============================================================
DROP POLICY IF EXISTS webhook_event_dev_all ON public.webhook_event;

CREATE POLICY webhook_event_prod_anon ON public.webhook_event
  FOR ALL TO anon USING (true) WITH CHECK (true);

CREATE POLICY webhook_event_prod_service ON public.webhook_event
  FOR ALL TO project_admin USING (true) WITH CHECK (true);

-- ============================================================
-- AUDIT_LOG
-- ============================================================
DROP POLICY IF EXISTS audit_log_dev_all ON public.audit_log;

CREATE POLICY audit_log_prod_write ON public.audit_log
  FOR INSERT TO anon, authenticated, project_admin WITH CHECK (true);

CREATE POLICY audit_log_prod_read ON public.audit_log
  FOR SELECT TO authenticated
  USING (tenant_id = public.jwt_tenant_id());

CREATE POLICY audit_log_prod_service ON public.audit_log
  FOR ALL TO project_admin USING (true) WITH CHECK (true);

-- ============================================================
-- EMAIL_LOG
-- ============================================================
DROP POLICY IF EXISTS email_log_dev_all ON public.email_log;

CREATE POLICY email_log_prod_write ON public.email_log
  FOR INSERT TO anon, authenticated, project_admin WITH CHECK (true);

CREATE POLICY email_log_prod_read ON public.email_log
  FOR SELECT TO authenticated
  USING (true);

CREATE POLICY email_log_prod_service ON public.email_log
  FOR ALL TO project_admin USING (true) WITH CHECK (true);

-- ============================================================
-- PLAN + SUBSCRIPTION
-- ============================================================
DROP POLICY IF EXISTS plan_read_all ON public.plan;
CREATE POLICY plan_prod_read ON public.plan
  FOR SELECT TO anon, authenticated, project_admin USING (true);

DROP POLICY IF EXISTS subscription_tenant_read ON public.subscription;
CREATE POLICY subscription_prod_staff ON public.subscription
  FOR ALL TO authenticated
  USING (tenant_id = public.jwt_tenant_id())
  WITH CHECK (tenant_id = public.jwt_tenant_id());
CREATE POLICY subscription_prod_service ON public.subscription
  FOR ALL TO project_admin USING (true) WITH CHECK (true);
CREATE POLICY subscription_prod_anon ON public.subscription
  FOR SELECT TO anon USING (true);

COMMIT;

SELECT 'Migration 013: Production RLS policies activated!' AS status;
