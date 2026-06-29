-- Data fisik varian untuk kalkulasi ongkir.
-- Default menjaga produk lama tetap dapat dijual, tetapi merchant harus
-- memperbarui nilai sebenarnya sebelum Biteship production diaktifkan.

ALTER TABLE public.variant
  ADD COLUMN IF NOT EXISTS weight_gram integer NOT NULL DEFAULT 1000
    CHECK (weight_gram BETWEEN 1 AND 1000000),
  ADD COLUMN IF NOT EXISTS length_cm integer NOT NULL DEFAULT 10
    CHECK (length_cm BETWEEN 1 AND 1000),
  ADD COLUMN IF NOT EXISTS width_cm integer NOT NULL DEFAULT 10
    CHECK (width_cm BETWEEN 1 AND 1000),
  ADD COLUMN IF NOT EXISTS height_cm integer NOT NULL DEFAULT 10
    CHECK (height_cm BETWEEN 1 AND 1000);

COMMENT ON COLUMN public.variant.weight_gram IS 'Berat aktual satu unit varian dalam gram.';
COMMENT ON COLUMN public.variant.length_cm IS 'Panjang paket satu unit varian dalam sentimeter.';
COMMENT ON COLUMN public.variant.width_cm IS 'Lebar paket satu unit varian dalam sentimeter.';
COMMENT ON COLUMN public.variant.height_cm IS 'Tinggi paket satu unit varian dalam sentimeter.';
