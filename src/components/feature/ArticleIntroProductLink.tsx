import { Link } from 'react-router-dom';
import type { ShopifyProduct } from '../../lib/shopify';
import { formatTwd } from '../../domain/algorithms';
import { trackSelectArticleItem } from '../../lib/funnelEvents';
import { sanitizeProductTitle } from './ProductCard';

/**
 * 文章開頭結論之後的一行商品文字連結（2026-12-17）。
 * 從 Google 進文章的人常在開頭讀完答案就離開（停留 7–9 秒），捲不到第一個章節之後的商品卡。
 * 店主 12/10 說過文章裡推商品太多，所以這裡只放一行文字、只放依文章挑的第一個有貨商品，不放圖。
 */
export default function ArticleIntroProductLink({
  product,
  articleHandle,
  label = '看相關款式：',
}: {
  product: ShopifyProduct | undefined;
  articleHandle: string;
  /** 前導字，預設「看相關款式：」；見 articleIntroLabel */
  label?: string;
}) {
  if (!product) return null;
  const id = product.id.split('/').pop() || product.id;
  const name = sanitizeProductTitle(product.name || product.title);

  return (
    <p className="not-prose my-6 border-l-2 border-brand/40 pl-3 text-sm leading-relaxed text-gray-600">
      {label}
      <Link
        to={`/product/${id}`}
        onClick={() => trackSelectArticleItem({ id, name, price: product.price }, 'intro', articleHandle)}
        className="font-semibold text-brand underline decoration-brand/30 underline-offset-4 hover:decoration-brand"
      >
        {name}
      </Link>
      <span className="ml-1.5 whitespace-nowrap text-gray-500">{formatTwd(product.price)} →</span>
    </p>
  );
}
