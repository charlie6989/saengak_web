-- FREESHIP 已於 2026-12-05 在 Shopify CARE 停用（狀態「已到期」）。網站改為自動免運（超商滿 NT$699、宅配滿 NT$1,500），
-- 店主決定隱藏 FREESHIP；資料庫同步標為停用，保留資料列供紀錄。
update public.promotions set is_active = false where code = 'FREESHIP' and is_active = true;
