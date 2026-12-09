import { Link } from 'react-router-dom';
import type { ShopifyProduct } from '../../lib/shopify';
import { shopifyImageUrl } from '../../lib/shopifyImage';
import { formatTwd } from '../../domain/algorithms';
import { compareAtPriceLabel } from '../../domain/solutionSection';
import { trackSelectArticleItem } from '../../lib/funnelEvents';
import { sanitizeProductTitle } from './ProductCard';

/** 文章正文中的商品卡（src/domain/articleProducts.ts）。精簡卡只放一個商品，完整卡列出全部。 */
export default function ArticleProductCard({
  products,
  variant,
  articleHandle,
}: {
  products: ShopifyProduct[];
  variant: 'early' | 'mid';
  articleHandle: string;
}) {
  const list = variant === 'early' ? products.slice(0, 1) : products;
  if (list.length === 0) return null;

  return (
    <aside
      aria-label="本篇相關商品"
      className={`not-prose rounded-xl border border-gray-200 bg-[#FAF8F5] ${variant === 'early' ? 'my-8 p-3 sm:p-4' : 'my-12 p-4 sm:p-6'}`}
    >
      {variant === 'mid' && (
        <div className="mb-3 flex items-baseline justify-between gap-3">
          <p className="text-sm font-bold text-gray-900">本篇相關商品</p>
          <p className="text-xs text-gray-500">依文章主題挑選</p>
        </div>
      )}
      <ul className={variant === 'mid' ? 'divide-y divide-gray-200/80' : ''}>
        {list.map((product) => {
          const id = product.id.split('/').pop() || product.id;
          const name = sanitizeProductTitle(product.name || product.title);
          const compare = product.originalPrice && product.originalPrice > product.price ? compareAtPriceLabel(product) : null;
          return (
            <li key={product.id}>
              <Link
                to={`/product/${id}`}
                onClick={() => trackSelectArticleItem({ id, name, price: product.price }, variant, articleHandle)}
                className={`group flex items-center gap-3.5 ${variant === 'mid' ? 'py-3 first:pt-0 last:pb-0' : ''}`}
              >
                <div className="h-16 w-16 shrink-0 overflow-hidden rounded-lg bg-white">
                  <img
                    src={shopifyImageUrl(product.image, 160)}
                    alt={name}
                    loading="lazy"
                    width={64}
                    height={64}
                    className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-105"
                  />
                </div>
                <div className="min-w-0 flex-1">
                  {variant === 'early' && <p className="mb-0.5 text-[11px] font-medium tracking-wide text-gray-500">本篇相關商品</p>}
                  <p className="line-clamp-2 text-sm font-semibold leading-snug text-gray-900 transition-colors group-hover:text-brand">{name}</p>
                  <p className="mt-1 flex items-center gap-2 text-sm">
                    <span className="font-bold text-brand">{formatTwd(product.price)}</span>
                    {compare && product.originalPrice && (
                      <span className={`text-xs text-gray-500 ${compare.struck ? 'line-through' : ''}`}>
                        {compare.prefix}{formatTwd(product.originalPrice)}
                      </span>
                    )}
                  </p>
                </div>
                <span className="shrink-0 whitespace-nowrap text-xs font-medium text-brand">
                  看商品 <i className="ri-arrow-right-s-line align-middle" aria-hidden="true"></i>
                </span>
              </Link>
            </li>
          );
        })}
      </ul>
    </aside>
  );
}
