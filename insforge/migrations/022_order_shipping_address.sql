ALTER TABLE public."order"
  ADD COLUMN IF NOT EXISTS shipping_address text NOT NULL DEFAULT '',
  ADD COLUMN IF NOT EXISTS shipping_city text NOT NULL DEFAULT '',
  ADD COLUMN IF NOT EXISTS shipping_postal_code text NOT NULL DEFAULT '',
  ADD COLUMN IF NOT EXISTS shipping_courier text NOT NULL DEFAULT '',
  ADD COLUMN IF NOT EXISTS shipping_service text NOT NULL DEFAULT '';

