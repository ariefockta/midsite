-- Harga coret (compare-at price) per varian.
-- Nullable: NULL berarti "tidak ada harga coret" untuk varian tersebut.
-- integer agar konsisten dengan price_idr (jumlah rupiah bulat).
-- Frontend hanya menampilkan coret ketika compare_at_price > price_idr.

ALTER TABLE public.variant
  ADD COLUMN IF NOT EXISTS compare_at_price integer
    CHECK (compare_at_price > 0);

COMMENT ON COLUMN public.variant.compare_at_price IS 'Harga coret (compare-at) satu unit varian dalam rupiah; NULL bila tidak ada. Ditampilkan hanya jika lebih besar dari price_idr.';

-- Muat ulang cache skema PostgREST agar kolom baru langsung dapat di-select.
NOTIFY pgrst, 'reload schema';
