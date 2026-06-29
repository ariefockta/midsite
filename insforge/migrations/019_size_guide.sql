-- 019: Size Guide per product + Variant Image
-- Size guide columns on product
ALTER TABLE public.product ADD COLUMN IF NOT EXISTS size_guide_enabled boolean NOT NULL DEFAULT false;
ALTER TABLE public.product ADD COLUMN IF NOT EXISTS size_guide_json jsonb NOT NULL DEFAULT '[]'::jsonb;
COMMENT ON COLUMN public.product.size_guide_json IS 'Array of {label, measurements: [{size, value}]}';

-- Variant image column
ALTER TABLE public.variant ADD COLUMN IF NOT EXISTS image_url text DEFAULT NULL;
