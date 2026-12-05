-- FREESHIP 已於 2026-12-05 在 Shopify CARE 與 promotions 停用（見 20261205140000）。
-- 會員已領取但未使用的 FREESHIP 仍標為 available，會員中心「可使用」會列出但結帳無法套用；
-- 店主 2026-12-05 決定改為 expired（不刪除，保留紀錄）。已使用的不動。
update public.user_coupons uc
set status = 'expired'
from public.promotions p
where p.id = uc.promotion_id
  and p.code = 'FREESHIP'
  and uc.status = 'available';
