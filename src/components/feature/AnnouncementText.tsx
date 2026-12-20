import { ENDORSEMENT } from '../../content/carePillars';
import { firstOrderRule, firstOrderSummary } from '../../content/promotionGuide';
import type { FirstOrderOffer } from '../../domain/firstOrderOffer';
import { DEFAULT_FREE_SHIPPING_THRESHOLD, DEFAULT_PICKUP_FREE_SHIPPING_THRESHOLD } from '../../domain/shipping';
import { formatTwd } from '../../domain/shippingMethods';

// 滿額免運用程式預設門檻（比照 lucissi.com：超商取貨滿 NT$699、宅配滿 NT$1,500 免運）。
// 超商取貨關閉或 site_settings 門檻改變時，這裡要一起改。
const PICKUP_FREE = `超商取貨滿 ${formatTwd(DEFAULT_PICKUP_FREE_SHIPPING_THRESHOLD)}`;
const THRESHOLDS = `${PICKUP_FREE}、宅配滿 ${formatTwd(DEFAULT_FREE_SHIPPING_THRESHOLD)} 免運`;

/**
 * 頂部公告列的文字。首單免運開放時（Shopify 折扣啟用）優先顯示，否則顯示滿額免運（店主 2026-12-21）。
 * 公告列只有一行：手機放一句，平板加「不用註冊」，桌機再加滿額免運。
 */
export default function AnnouncementText({ offer }: { offer: FirstOrderOffer | null }) {
  if (!offer) {
    return (
      <>
        <span className="sm:hidden">{ENDORSEMENT}｜{PICKUP_FREE} 免運</span>
        <span className="hidden sm:inline">{ENDORSEMENT}｜{THRESHOLDS}</span>
      </>
    );
  }
  return (
    <>
      <span className="sm:hidden">{ENDORSEMENT}｜{firstOrderRule(offer.minSpend)}</span>
      <span className="hidden sm:inline">
        {ENDORSEMENT}｜{firstOrderSummary(offer.minSpend)}
        <span className="hidden lg:inline">｜{THRESHOLDS}</span>
      </span>
    </>
  );
}
