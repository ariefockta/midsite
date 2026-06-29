ALTER TABLE public.address
  ADD COLUMN IF NOT EXISTS village text NOT NULL DEFAULT '';

ALTER TABLE public."order"
  ADD COLUMN IF NOT EXISTS shipping_province text NOT NULL DEFAULT '',
  ADD COLUMN IF NOT EXISTS shipping_district text NOT NULL DEFAULT '',
  ADD COLUMN IF NOT EXISTS shipping_village text NOT NULL DEFAULT '';

NOTIFY pgrst, 'reload schema';
