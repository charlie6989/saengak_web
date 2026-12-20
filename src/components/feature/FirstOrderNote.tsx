import { firstOrderSummary } from '../../content/promotionGuide';
import type { FirstOrderOffer } from '../../domain/firstOrderOffer';

/** 文章頁商品區的首單免運說明（2026-12-21）。offer 由 useFirstOrderOffer 讀取，Shopify 停用折扣時不顯示。 */
export default function FirstOrderNote({ offer, className = '' }: { offer: FirstOrderOffer | null; className?: string }) {
  if (!offer) return null;
  return (
    <p className={`flex items-center gap-1.5 text-xs font-semibold text-eucalyptus ${className}`} data-testid="article-first-order">
      <i className="ri-gift-line" aria-hidden="true"></i>
      {firstOrderSummary(offer.minSpend)}
    </p>
  );
}
