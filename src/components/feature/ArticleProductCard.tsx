import { Link } from 'react-router-dom';
import type { ShopifyProduct } from '../../lib/shopify';
import { shopifyImageUrl } from '../../lib/shopifyImage';
import { formatTwd } from '../../domain/algorithms';
import { compareAtPriceLabel } from '../../domain/solutionSection';
import { trackSelectArticleItem } from '../../lib/funnelEvents';
import type { FirstOrderOffer } from '../../domain/firstOrderOffer';
import { sanitizeProductTitle } from './ProductCard';
import FirstOrderNote from './FirstOrderNote';

/**
 * 文章正文中的商品卡（src/domain/articleProducts.ts），每篇一張。
 * 方形大圖（2026-12-10 起；原本 64px 小圖在手機上看不清楚）：手機一列約兩張半、可左右滑，平板以上三欄。
 */
export default function ArticleProductCard({ products, articleHandle, firstOrderOffer = null }: {
  products: ShopifyProduct[];
  articleHandle: string;
  firstOrderOffer?: FirstOrderOffer | null;
}) {
  const list = products.slice(0, 3);
  if (list.length === 0) return null;

  return (
    <aside aria-label="本篇相關商品" className="not-prose my-10 overflow-hidden rounded-xl border border-gray-200 bg-[#FAF8F5] py-4 sm:p-5">
      <p className="mb-3 px-4 text-sm font-bold text-gray-900 sm:px-0">本篇相關商品</p>
      <ul className="flex snap-x snap-mandatory scroll-px-4 gap-3 overflow-x-auto px-4 [scrollbar-width:none] sm:grid sm:grid-cols-3 sm:gap-4 sm:overflow-visible sm:px-0">
        {list.map((product) => {
          const id = product.id.split('/').pop() || product.id;
          const name = sanitizeProductTitle(product.name || product.title);
          const compare = product.originalPrice && product.originalPrice > product.price ? compareAtPriceLabel(product) : null;
          return (
            <li key={product.id} className="w-[45%] shrink-0 snap-start sm:w-auto sm:min-w-0">
              <Link
                to={`/product/${id}`}
                onClick={() => trackSelectArticleItem({ id, name, price: product.price }, 'inline', articleHandle)}
                className="group block"
              >
                <div className="aspect-square overflow-hidden rounded-lg bg-white">
                  <img
                    src={shopifyImageUrl(product.image, 480)}
                    alt={name}
                    loading="lazy"
                    width={240}
                    height={240}
                    className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-105"
                  />
                </div>
                <p className="mt-2 line-clamp-2 text-xs font-semibold leading-snug text-gray-900 transition-colors group-hover:text-brand sm:text-sm">{name}</p>
                <p className="mt-1 flex flex-wrap items-baseline gap-x-1.5 text-xs sm:text-sm">
                  <span className="font-bold text-brand">{formatTwd(product.price)}</span>
                  {compare && product.originalPrice && (
                    <span className={`text-[11px] text-gray-500 ${compare.struck ? 'line-through' : ''}`}>
                      {compare.prefix}{formatTwd(product.originalPrice)}
                    </span>
                  )}
                </p>
              </Link>
            </li>
          );
        })}
      </ul>
      <FirstOrderNote offer={firstOrderOffer} className="mt-3 px-4 sm:px-0" />
    </aside>
  );
}
