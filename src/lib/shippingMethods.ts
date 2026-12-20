import { useEffect, useState } from 'react';
import { resolveShippingMethods, type ShippingMethods } from '../domain/shippingMethods';
import type { FirstOrderOffer } from '../domain/firstOrderOffer';
import { fetchFirstOrderOffer, fetchShippingSettings } from './promotions';
import { fetchStorePickupSettings } from './pickupPoints';

/**
 * 頁面共用的配送方式與運費：宅配免運門檻與黑貓宅配運費來自 /api/shopify/discounts 的 siteSettings，
 * 超商取貨開關、超商免運門檻、超商與順豐宅配運費來自公開 site_settings。讀取前先用程式預設值。
 *
 * @param assumePickupEnabled 讀取前是否先當作超商取貨已開放（說明頁用 true，避免先顯示少了超商的文字）
 */
export function useShippingMethods(assumePickupEnabled = false): ShippingMethods {
  const [methods, setMethods] = useState<ShippingMethods>(() => resolveShippingMethods({ pickupEnabled: assumePickupEnabled }));

  useEffect(() => {
    let active = true;
    void Promise.all([fetchShippingSettings(), fetchStorePickupSettings()]).then(([shipping, pickup]) => {
      if (!active) return;
      setMethods(resolveShippingMethods({
        freeShippingThreshold: shipping.freeShippingThreshold,
        pickupFreeShippingThreshold: pickup.pickupFreeShippingThreshold,
        defaultShippingFee: shipping.defaultShippingFee,
        sfHomeShippingFee: pickup.sfHomeShippingFee,
        pickupShippingFee: pickup.shippingFee,
        pickupEnabled: pickup.enabled,
      }));
    });
    return () => { active = false; };
  }, []);

  return methods;
}

/** 首單免運是否開放（Shopify 折扣啟用時才有值）；讀取前與讀取失敗都是 null。 */
export function useFirstOrderOffer(): FirstOrderOffer | null {
  const [offer, setOffer] = useState<FirstOrderOffer | null>(null);

  useEffect(() => {
    let active = true;
    void fetchFirstOrderOffer().then((value) => {
      if (active) setOffer(value);
    });
    return () => { active = false; };
  }, []);

  return offer;
}

let announcedOffer: FirstOrderOffer | null = null;
let announcedOfferRequest: Promise<FirstOrderOffer | null> | null = null;

/**
 * 頂部公告列用的首單免運：每次開啟網站只讀一次，站內換頁沿用結果。
 * 每個頁面都有自己的 Header，若每次重讀（API 約 1.5 秒），換頁時公告列會先閃回滿額免運。
 * 優惠在瀏覽途中停用時，重新整理才會更新；購物車與結帳仍各自讀最新狀態。
 */
export function useAnnouncedFirstOrderOffer(): FirstOrderOffer | null {
  const [offer, setOffer] = useState<FirstOrderOffer | null>(announcedOffer);

  useEffect(() => {
    let active = true;
    announcedOfferRequest ??= fetchFirstOrderOffer().then((value) => (announcedOffer = value));
    void announcedOfferRequest.then((value) => {
      if (active) setOffer(value);
    });
    return () => { active = false; };
  }, []);

  return offer;
}
