-- Each UPDATE matches the card as it stood on 27 Dec 2026, so one whose status or quarter changed in /admin/roadmap since is left alone.

UPDATE public.roadmap_items
SET status = 'shipped',
    shipped_month = '2026-11',
    sort_order = 14,
    archived_at = NOW(),
    updated_at = NOW()
WHERE id = 'ebay-shipping-labels'
  AND status = 'building';

UPDATE public.roadmap_items
SET status = 'shipped',
    shipped_month = '2026-12',
    sort_order = 15,
    marketplaces = ARRAY['depop', 'vinted', 'ebay']::TEXT[],
    description = '{"en":"Sales, profit and fees from Depop, Vinted and eBay side by side, for any period.","fr":"Ventes, bénéfices et frais de Depop, Vinted et eBay côte à côte, sur la période de votre choix.","es":"Ventas, beneficio y comisiones de Depop, Vinted y eBay lado a lado, para cualquier periodo.","de":"Verkäufe, Gewinn und Gebühren von Depop, Vinted und eBay nebeneinander, für jeden Zeitraum.","ar":"المبيعات والأرباح والرسوم من Depop وVinted وeBay جنباً إلى جنب، لأي فترة.","zh":"并排查看 Depop、Vinted 和 eBay 的销售额、利润和费用，可选任意时间段。"}'::jsonb,
    updated_at = NOW()
WHERE id = 'analytics-dashboard'
  AND status = 'exploring';

UPDATE public.roadmap_items
SET archived_at = NOW(),
    updated_at = NOW()
WHERE id IN ('create-listing', 'relist-on-ebay')
  AND status = 'shipped'
  AND archived_at IS NULL;

-- The Etsy card, made in the console as a copy of the Poshmark one.
UPDATE public.roadmap_items
SET target_quarter = '2027-Q2',
    sort_order = 2,
    updated_at = NOW()
WHERE id = 'poshmark-integration-copy'
  AND target_quarter = '2026-Q4';

INSERT INTO public.roadmap_items (
  id, status, sort_order, tag, marketplaces, target_quarter, shipped_month,
  title, description
)
VALUES (
  'shopify-integration', 'building', 1, 'marketplaces', '{}'::TEXT[], '2027-Q1', NULL,
  '{"en":"Shopify integration","fr":"Intégration Shopify","es":"Integración con Shopify","de":"Shopify-Integration","ar":"التكامل مع Shopify","zh":"Shopify 集成"}'::jsonb,
  '{"en":"Bring your Shopify store into SaleLinx and crosslist to and from Shopify, Depop, Vinted and eBay.","fr":"Ajoutez votre boutique Shopify à SaleLinx et faites du crosslisting entre Shopify, Depop, Vinted et eBay.","es":"Añade tu tienda de Shopify a SaleLinx y haz crosslisting entre Shopify, Depop, Vinted y eBay.","de":"Hole deinen Shopify-Shop in SaleLinx und crossliste zwischen Shopify, Depop, Vinted und eBay.","ar":"أضف متجرك على Shopify إلى SaleLinx وانشر بين Shopify وDepop وVinted وeBay.","zh":"把你的 Shopify 店铺接入 SaleLinx，在 Shopify、Depop、Vinted 和 eBay 之间同步上架。"}'::jsonb
)
ON CONFLICT (id) DO NOTHING;

INSERT INTO public.roadmap_items (
  id, status, sort_order, tag, marketplaces, target_quarter, shipped_month,
  title, description
)
VALUES (
  'mobile-apps', 'shipped', 16, NULL, '{}'::TEXT[], NULL, '2026-12',
  '{"en":"iPhone and Android apps","fr":"Applications iPhone et Android","es":"Apps para iPhone y Android","de":"Apps für iPhone und Android","ar":"تطبيقا iPhone وAndroid","zh":"iPhone 和 Android 应用"}'::jsonb,
  '{"en":"SaleLinx on your phone, from the App Store and Google Play.","fr":"SaleLinx sur votre téléphone, depuis l''App Store et Google Play.","es":"SaleLinx en tu teléfono, desde el App Store y Google Play.","de":"SaleLinx auf deinem Handy, aus dem App Store und von Google Play.","ar":"SaleLinx على هاتفك، من App Store وGoogle Play.","zh":"在手机上使用 SaleLinx，可从 App Store 和 Google Play 下载。"}'::jsonb
)
ON CONFLICT (id) DO NOTHING;
