-- Sync all persisted plans with the public landing-page offer:
-- Starter (free), Pro (Rp99K), Business (Rp299K).
ALTER TABLE public.plan DROP CONSTRAINT IF EXISTS plan_code_check;

UPDATE public.subscription SET plan_code = 'starter' WHERE plan_code = 'free';
UPDATE public.subscription SET plan_code = 'pro' WHERE plan_code = 'basic';

DELETE FROM public.plan WHERE code IN ('free', 'basic');

ALTER TABLE public.plan
  ADD CONSTRAINT plan_code_check CHECK (code IN ('starter', 'pro', 'business'));

INSERT INTO public.plan (code, price_idr, quota_json)
VALUES
  ('starter', 0, '{"max_products":3,"max_staff":1,"max_custom_domains":0,"advanced_analytics":false,"voucher":false,"multi_template":false,"export_csv":false,"chat_support":false,"priority_support":false,"whatsapp_support":false,"api_access":false,"white_label":false}'),
  ('pro', 99000, '{"max_products":100,"max_staff":5,"max_custom_domains":1,"advanced_analytics":false,"voucher":true,"multi_template":true,"export_csv":true,"chat_support":true,"priority_support":false,"whatsapp_support":false,"api_access":false,"white_label":false}'),
  ('business', 299000, '{"max_products":-1,"max_staff":-1,"max_custom_domains":5,"advanced_analytics":true,"voucher":true,"multi_template":true,"export_csv":true,"chat_support":true,"priority_support":true,"whatsapp_support":true,"api_access":true,"white_label":true}')
ON CONFLICT (code) DO UPDATE SET
  price_idr = EXCLUDED.price_idr,
  quota_json = EXCLUDED.quota_json;
