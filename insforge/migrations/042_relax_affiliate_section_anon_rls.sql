-- Migration 042: Longgarkan (relax) policy anon (storefront public read) untuk
-- `affiliate_link` dan `product_section`.
--
-- Masalah: Migration 041 membuat kedua tabel ini dengan policy anon yang meniru
-- versi product_image yang SUDAH USANG dan lebih ketat -- policy tersebut
-- mensyaratkan JWT claim `storefront_tenant_id`. Storefront dev tidak pernah
-- mengeset claim itu, sehingga pembacaan anon selalu mengembalikan NOL baris:
-- tombol afiliasi dan section dropship tidak pernah tampil di storefront publik.
--
-- Perbaikan: samakan dengan pola relaxed yang benar & aktif, `product_image_prod_anon`
-- (migration 013): cukup scope lewat subquery product published, tanpa claim.
-- Pembacaan storefront sudah di-scope oleh filter eksplisit `tenant_id=eq.` di
-- lapisan query ditambah subquery product published; claim `storefront_tenant_id`
-- tidak di-wire di environment ini sehingga mensyaratkannya diam-diam mengembalikan
-- nol baris.
--
-- Hanya policy anon SELECT yang berubah. Policy admin (`_admin_all`) dari 041
-- TIDAK disentuh. Idempotent (DROP POLICY IF EXISTS sebelum CREATE).

-- affiliate_link: ganti policy anon dengan pola claim-free (mirror product_image_prod_anon).
DROP POLICY IF EXISTS affiliate_link_storefront_read ON public.affiliate_link;
CREATE POLICY affiliate_link_storefront_read ON public.affiliate_link
  FOR SELECT TO anon
  USING (product_id IN (SELECT id FROM public.product WHERE status = 'published'));

-- product_section: ganti policy anon dengan pola claim-free (mirror product_image_prod_anon).
DROP POLICY IF EXISTS product_section_storefront_read ON public.product_section;
CREATE POLICY product_section_storefront_read ON public.product_section
  FOR SELECT TO anon
  USING (product_id IN (SELECT id FROM public.product WHERE status = 'published'));

-- Muat ulang cache skema PostgREST agar perubahan policy langsung berlaku.
NOTIFY pgrst, 'reload schema';
