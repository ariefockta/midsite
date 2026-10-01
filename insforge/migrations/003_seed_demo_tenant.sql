-- Migration 003: Seed tenant demo + produk awal untuk pengembangan storefront
-- Hanya dijalankan di environment dev. Idempotent.

DO $$
DECLARE
  v_tenant_id uuid;
  v_category_id uuid;
  v_product_id uuid;
BEGIN
  -- Ambil atau buat tenant demo
  SELECT id INTO v_tenant_id FROM public.tenant WHERE subdomain = 'demo';
  IF v_tenant_id IS NULL THEN
    INSERT INTO public.tenant (subdomain, name)
    VALUES ('demo', 'Toko Demo')
    RETURNING id INTO v_tenant_id;

    INSERT INTO public.subscription (tenant_id, plan_code, status)
    VALUES (v_tenant_id, 'starter', 'active');
  END IF;

  -- Kategori
  SELECT id INTO v_category_id FROM public.category WHERE tenant_id = v_tenant_id AND slug = 'pakaian';
  IF v_category_id IS NULL THEN
    INSERT INTO public.category (tenant_id, slug, name)
    VALUES (v_tenant_id, 'pakaian', 'Pakaian')
    RETURNING id INTO v_category_id;
  END IF;

  -- Produk demo
  IF NOT EXISTS (SELECT 1 FROM public.product WHERE tenant_id = v_tenant_id AND slug = 'kaos-polos-hitam') THEN
    INSERT INTO public.product (tenant_id, category_id, slug, title, description, status, published_at)
    VALUES (v_tenant_id, v_category_id, 'kaos-polos-hitam', 'Kaos Polos Hitam',
            'Kaos polos berbahan katun combed 30s, nyaman dipakai sehari-hari.',
            'published', now())
    RETURNING id INTO v_product_id;

    INSERT INTO public.variant (tenant_id, product_id, sku, title, price_idr)
    VALUES
      (v_tenant_id, v_product_id, 'KPH-S', 'Ukuran S', 79000),
      (v_tenant_id, v_product_id, 'KPH-M', 'Ukuran M', 79000),
      (v_tenant_id, v_product_id, 'KPH-L', 'Ukuran L', 89000);

    INSERT INTO public.inventory (tenant_id, variant_id, quantity, low_stock_threshold)
    SELECT v_tenant_id, v.id, 50, 5 FROM public.variant v WHERE v.product_id = v_product_id;
  END IF;

  IF NOT EXISTS (SELECT 1 FROM public.product WHERE tenant_id = v_tenant_id AND slug = 'tote-bag-canvas') THEN
    INSERT INTO public.product (tenant_id, category_id, slug, title, description, status, published_at)
    VALUES (v_tenant_id, v_category_id, 'tote-bag-canvas', 'Tote Bag Canvas',
            'Tote bag canvas tebal kapasitas besar, cocok untuk daily carry.',
            'published', now())
    RETURNING id INTO v_product_id;

    INSERT INTO public.variant (tenant_id, product_id, sku, title, price_idr)
    VALUES
      (v_tenant_id, v_product_id, 'TBC-NATURAL', 'Natural', 65000),
      (v_tenant_id, v_product_id, 'TBC-BLACK',   'Hitam',   69000);

    INSERT INTO public.inventory (tenant_id, variant_id, quantity, low_stock_threshold)
    SELECT v_tenant_id, v.id, 30, 3 FROM public.variant v WHERE v.product_id = v_product_id;
  END IF;
END $$;
