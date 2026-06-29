-- 025: Human-readable labels for saved customer addresses (Rumah, Kantor, etc.)

ALTER TABLE public.address
  ADD COLUMN IF NOT EXISTS label text NOT NULL DEFAULT 'Alamat';
