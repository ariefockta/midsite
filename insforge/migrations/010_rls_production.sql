-- Migration 010: Production RLS Policies
-- Replaces dev policies with JWT claim-based tenant isolation.
--
-- ACTIVATION: Set env APPLY_PRODUCTION_RLS=1 dan jalankan migration ini
-- setelah Insforge Auth custom claims di-wire (tenant_id, actor_kind, role).
--
-- Untuk testing: bisa dijalankan manual di psql setelah verifikasi JWT claims.

-- Helper function: extract tenant_id from JWT
CREATE OR REPLACE FUNCTION public.jwt_tenant_id() RETURNS uuid AS $$
  SELECT NULLIF(current_setting('request.jwt.claim.tenant_id', true), '')::uuid;
$$ LANGUAGE sql STABLE;

CREATE OR REPLACE FUNCTION public.jwt_actor_kind() RETURNS text AS $$
  SELECT NULLIF(current_setting('request.jwt.claim.actor_kind', true), '');
$$ LANGUAGE sql STABLE;

CREATE OR REPLACE FUNCTION public.jwt_role() RETURNS text AS $$
  SELECT NULLIF(current_setting('request.jwt.claim.role', true), '');
$$ LANGUAGE sql STABLE;

CREATE OR REPLACE FUNCTION public.jwt_email() RETURNS text AS $$
  SELECT NULLIF(current_setting('request.jwt.claim.email', true), '');
$$ LANGUAGE sql STABLE;

-- ============================================================
-- PRODUCTION POLICIES (ganti dev policies)
-- Uncomment block ini saat siap untuk production.
-- ============================================================

-- TENANT: staff bisa baca tenant sendiri
-- DROP POLICY IF EXISTS tenant_dev_anon_read ON public.tenant;
-- CREATE POLICY tenant_prod_staff_read ON public.tenant
--   FOR SELECT TO authenticated
--   USING (id = public.jwt_tenant_id() AND public.jwt_actor_kind() = 'staff');

-- TENANT: anon bisa baca tenant untuk subdomain resolution (storefront)
-- CREATE POLICY tenant_prod_anon_resolve ON public.tenant
--   FOR SELECT TO anon
--   USING (true); -- needed for subdomain lookup; exposes only id+subdomain+name

-- PRODUCT: storefront anon = published only, filtered by tenant in query
-- DROP POLICY IF EXISTS product_dev_anon_read ON public.product;
-- CREATE POLICY product_prod_storefront ON public.product
--   FOR SELECT TO anon
--   USING (status = 'published');

-- PRODUCT: staff full CRUD on own tenant
-- CREATE POLICY product_prod_staff ON public.product
--   FOR ALL TO authenticated
--   USING (tenant_id = public.jwt_tenant_id() AND public.jwt_actor_kind() = 'staff')
--   WITH CHECK (tenant_id = public.jwt_tenant_id());

-- ORDER: customer sees own orders only
-- DROP POLICY IF EXISTS order_dev_anon_read ON public."order";
-- CREATE POLICY order_prod_customer ON public."order"
--   FOR SELECT TO authenticated
--   USING (
--     tenant_id = public.jwt_tenant_id()
--     AND (public.jwt_actor_kind() = 'staff' OR customer_email = public.jwt_email())
--   );

-- ORDER: anon can INSERT (checkout)
-- DROP POLICY IF EXISTS order_dev_anon_insert ON public."order";
-- CREATE POLICY order_prod_checkout ON public."order"
--   FOR INSERT TO anon
--   WITH CHECK (true); -- tenant_id enforced by application

-- INVENTORY: staff only
-- CREATE POLICY inventory_prod_staff ON public.inventory
--   FOR ALL TO authenticated
--   USING (tenant_id = public.jwt_tenant_id() AND public.jwt_actor_kind() = 'staff')
--   WITH CHECK (tenant_id = public.jwt_tenant_id());

-- WEBHOOK_EVENT: system only (service role)
-- DROP POLICY IF EXISTS webhook_event_dev_all ON public.webhook_event;
-- CREATE POLICY webhook_event_prod_service ON public.webhook_event
--   FOR ALL TO authenticated
--   USING (public.jwt_role() = 'service_role')
--   WITH CHECK (true);

-- AUDIT_LOG: owner/admin read, system write
-- DROP POLICY IF EXISTS audit_log_dev_all ON public.audit_log;
-- CREATE POLICY audit_log_prod_read ON public.audit_log
--   FOR SELECT TO authenticated
--   USING (
--     tenant_id = public.jwt_tenant_id()
--     AND public.jwt_role() IN ('owner', 'admin')
--   );
-- CREATE POLICY audit_log_prod_write ON public.audit_log
--   FOR INSERT TO authenticated, anon
--   WITH CHECK (true); -- system writes audit logs

-- ============================================================
-- CURRENT: Keep dev policies active for development
-- ============================================================
SELECT 'Migration 010: Production RLS helper functions created. Policies commented (activate for production).' AS status;
