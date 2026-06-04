-- Migration 005: Dev-only policies
--
-- Untuk MVP frontend pakai service key tanpa flow JWT lengkap, kita izinkan
-- role anon membaca beberapa tabel agar storefront publik dan admin (pakai
-- service key sebagai bearer pseudo-JWT) bisa berfungsi.
--
-- Di production, hapus migrasi ini dan pakai claim JWT (lihat policy lain).

-- Anon dapat read tenant (untuk subdomain resolution)
DROP POLICY IF EXISTS tenant_dev_anon_read ON public.tenant;
CREATE POLICY tenant_dev_anon_read ON public.tenant
  FOR SELECT TO anon
  USING (true);

-- Anon dapat read product yang published
DROP POLICY IF EXISTS product_dev_anon_read ON public.product;
CREATE POLICY product_dev_anon_read ON public.product
  FOR SELECT TO anon
  USING (status = 'published');

-- Anon dapat read variant dari product yang published
DROP POLICY IF EXISTS variant_dev_anon_read ON public.variant;
CREATE POLICY variant_dev_anon_read ON public.variant
  FOR SELECT TO anon
  USING (product_id IN (SELECT id FROM public.product WHERE status = 'published'));

-- Anon dapat read category & product_image untuk product yang published
DROP POLICY IF EXISTS category_dev_anon_read ON public.category;
CREATE POLICY category_dev_anon_read ON public.category
  FOR SELECT TO anon
  USING (true);

DROP POLICY IF EXISTS product_image_dev_anon_read ON public.product_image;
CREATE POLICY product_image_dev_anon_read ON public.product_image
  FOR SELECT TO anon
  USING (product_id IN (SELECT id FROM public.product WHERE status = 'published'));

-- Untuk admin dashboard MVP: izinkan project_admin untuk full access ke
-- tenant, product, variant, category, inventory, product_image. project_admin
-- sudah punya project_admin_policy (USING true) yang dibuat oleh event trigger
-- saat tabel dibuat. Verifikasi:
--   docker exec midsite-postgres psql -U postgres -d insforge -c "\dp tenant"
