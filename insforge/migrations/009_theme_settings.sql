-- Migration 009: Theme settings table untuk storefront editor
-- Setiap tenant punya satu theme_settings aktif (Req 4.2-4.8)

CREATE TABLE IF NOT EXISTS public.theme_settings (
  id                uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  tenant_id         uuid NOT NULL UNIQUE REFERENCES public.tenant(id) ON DELETE CASCADE,
  template_id       text NOT NULL DEFAULT 'lentera',
  primary_color     text NOT NULL DEFAULT '#00535b',
  secondary_color   text NOT NULL DEFAULT '#8e4e14',
  font_heading      text NOT NULL DEFAULT 'Plus Jakarta Sans',
  font_body         text NOT NULL DEFAULT 'Plus Jakarta Sans',
  logo_url          text,
  published_settings jsonb NOT NULL DEFAULT '{}'::jsonb,
  draft_settings    jsonb NOT NULL DEFAULT '{}'::jsonb,
  published_at      timestamptz,
  created_at        timestamptz NOT NULL DEFAULT now(),
  updated_at        timestamptz NOT NULL DEFAULT now()
);

-- RLS
ALTER TABLE public.theme_settings ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS theme_settings_dev_all ON public.theme_settings;
CREATE POLICY theme_settings_dev_all ON public.theme_settings
  FOR ALL TO anon, authenticated
  USING (true) WITH CHECK (true);

-- Trigger immutability tenant_id
DROP TRIGGER IF EXISTS trg_theme_settings_tenant_immutable ON public.theme_settings;
CREATE TRIGGER trg_theme_settings_tenant_immutable
  BEFORE UPDATE ON public.theme_settings
  FOR EACH ROW EXECUTE FUNCTION public.assert_tenant_id_immutable();

-- Seed theme for demo tenant
INSERT INTO public.theme_settings (tenant_id, template_id, primary_color, secondary_color)
SELECT id, 'lentera', '#00535b', '#8e4e14'
FROM public.tenant WHERE subdomain = 'demo'
ON CONFLICT (tenant_id) DO NOTHING;
