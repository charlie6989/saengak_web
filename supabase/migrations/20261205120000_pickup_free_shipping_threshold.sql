-- 免運比照 lucissi.com，2026-12-05 店主決定：超商取貨單筆滿 NT$699、宅配單筆滿 NT$1,500 免運（原本全部 NT$1,500）。
-- 須與 Shopify 三個超商運費（7-11取貨、全家取貨、萊爾富取貨）的免運條件同時切換；宅配門檻 free_shipping_threshold 不變。
begin;

insert into public.site_settings (key, value, is_public, description)
values ('pickup_free_shipping_threshold', '699'::jsonb, true, '超商取貨免運門檻（7-11取貨、全家取貨、萊爾富取貨；新台幣，不高於宅配門檻 free_shipping_threshold）')
on conflict (key) do nothing;

update public.site_settings
   set description = '超商取貨運費（7-11取貨、全家取貨、萊爾富取貨；新台幣，達超商免運門檻 pickup_free_shipping_threshold 免運）'
 where key = 'pickup_shipping_fee';

commit;
