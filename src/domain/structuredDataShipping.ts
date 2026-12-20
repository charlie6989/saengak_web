import { cheapestHomeFee, freeShippingThresholdFor, resolveShippingMethods } from './shippingMethods.js';

export interface StructuredDataShippingOption {
  /** 運送政策的 @id 片段（https://lucissicare.com/#…），每個商品頁相同 */
  id: string;
  name: string;
  /** schema.org FulfillmentTypeEnumeration：送到地址，或送到取貨點由顧客領取 */
  fulfillmentType: string;
  /** 這個商品單買一件的運費 */
  rate: number;
  /** 未達免運門檻的運費 */
  fee: number;
  /** 單筆滿多少免運 */
  freeFrom: number;
}

/**
 * 結構化資料（Product JSON-LD 的 shippingDetails）標示的單件運費，伺服器 head 與商品頁共用。
 * - 宅配：最便宜的宅配運費（比照 LUCISSI：順豐宅配 NT$130），達宅配門檻為 0。
 * - 超商取貨（2026-12-21 店主決定加入）：NT$69，達超商門檻為 0；標明是取貨點，不是送到地址。
 * 與 Merchant Center 的兩個運費方案一致；Google 以 Merchant Center 的設定優先。
 * 用程式預設值（src/domain/shippingMethods.ts）；正式運費、門檻改變或超商取貨停用時改那裡與這裡。
 */
export function structuredDataShippingOptions(price: number): StructuredDataShippingOption[] {
  const methods = resolveShippingMethods({ pickupEnabled: true });
  const option = (id: string, name: string, type: string, fee: number, pickup: boolean): StructuredDataShippingOption => {
    const freeFrom = freeShippingThresholdFor(methods, pickup);
    return { id, name, fulfillmentType: `https://schema.org/${type}`, rate: price >= freeFrom ? 0 : fee, fee, freeFrom };
  };
  return [
    option('shipping-home', '宅配', 'FulfillmentTypeDelivery', cheapestHomeFee(methods), false),
    option('shipping-pickup', '超商取貨', 'FulfillmentTypeCollectionPoint', Math.min(...methods.pickupMethods.map((method) => method.fee)), true),
  ];
}
