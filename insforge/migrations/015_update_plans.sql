-- Migration 015: Update plan pricing and quotas to match landing page
-- Starter: 5 products, Basic: Rp 49K, Pro: Rp 199K, Business: Rp 499K

ALTER TABLE public.plan DROP CONSTRAINT IF EXISTS plan_code_check;
ALTER TABLE public.plan
  ADD CONSTRAINT plan_code_check CHECK (code IN ('free', 'starter', 'basic', 'pro', 'business'));

UPDATE public.plan SET 
  price_idr = 0,
  quota_json = '{"max_products": 5, "max_staff": 1, "max_custom_domains": 0, "storage_mb": 100, "emails_per_month": 100, "advanced_analytics": false, "branding": true, "voucher": false, "multi_template": false, "export_csv": false, "chat_support": false, "priority_support": false, "api_access": false, "white_label": false}'
WHERE code = 'free';

UPDATE public.plan SET 
  price_idr = 49000,
  quota_json = '{"max_products": 100, "max_staff": 3, "max_custom_domains": 1, "storage_mb": 1000, "emails_per_month": 5000, "advanced_analytics": false, "branding": false, "voucher": true, "multi_template": false, "export_csv": false, "chat_support": true, "priority_support": false, "api_access": false, "white_label": false}'
WHERE code = 'basic';

UPDATE public.plan SET 
  price_idr = 199000,
  quota_json = '{"max_products": 1000, "max_staff": 10, "max_custom_domains": 3, "storage_mb": 10000, "emails_per_month": 50000, "advanced_analytics": true, "branding": false, "voucher": true, "multi_template": true, "export_csv": true, "chat_support": true, "priority_support": true, "api_access": false, "white_label": false}'
WHERE code = 'pro';

UPDATE public.plan SET 
  price_idr = 499000,
  quota_json = '{"max_products": -1, "max_staff": -1, "max_custom_domains": 10, "storage_mb": 100000, "emails_per_month": -1, "advanced_analytics": true, "branding": false, "voucher": true, "multi_template": true, "export_csv": true, "chat_support": true, "priority_support": true, "api_access": true, "white_label": true}'
WHERE code = 'business';

-- Rename safely while subscriptions still reference the old primary key.
INSERT INTO public.plan (code, price_idr, quota_json, created_at)
SELECT 'starter', price_idr, quota_json, created_at
FROM public.plan
WHERE code = 'free'
ON CONFLICT (code) DO UPDATE SET
  price_idr = EXCLUDED.price_idr,
  quota_json = EXCLUDED.quota_json;

UPDATE public.subscription SET plan_code = 'starter' WHERE plan_code = 'free';
DELETE FROM public.plan WHERE code = 'free';
