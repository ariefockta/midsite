-- Migration 017: Add content_json column for storefront content editor
-- Allows merchants to customize hero, navbar, and footer text content

ALTER TABLE public.theme_settings
  ADD COLUMN IF NOT EXISTS content_json jsonb NOT NULL DEFAULT '{}'::jsonb;

COMMENT ON COLUMN public.theme_settings.content_json IS 'Custom storefront content: hero, navbar, footer text/settings';
