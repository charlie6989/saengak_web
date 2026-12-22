
import { useState } from 'react';
import { Link } from 'react-router-dom';
import { resolveDisplayVendor } from '../../lib/brandOwnership';
import { isProductSoldOut } from '../../domain/algorithms';
import { compareAtPriceLabel, isBundleProduct } from '../../domain/solutionSection';
import { PRODUCT_CARD_IMAGE_WIDTH, shopifyImageUrl } from '../../lib/shopifyImage';
import { useFavorites } from '../../contexts/FavoritesContext';
import { cardDescription } from '../../domain/productCardText';

interface Product {
  id: string | number;
  name: string;
  price: number;
  originalPrice?: number;
  image: string;
  hoverImage?: string;
  description: string;
  reviews?: number;
  isBest?: boolean;
  isNew?: boolean;
  productType?: string;
  vendor?: string;
  subtitle?: string;
  promotionBadge?: string;
  tags?: string[];
  availableForSale?: boolean;
  variants?: Array<{
    id?: string;
    availableForSale?: boolean;
    quantityAvailable?: number;
  }>;
}

interface ProductCardProps {
  product: Product;
  /** 首屏的卡片（列表第一排）：圖片立即以高優先載入；其他卡片捲到附近才載入。 */
  priority?: boolean;
}

/**
 * 清洗商品標題：只移除表情符號、商店名前綴與「現貨」等拍賣字樣。
 * 品名以 Shopify 為準，不改寫、不截字；過長時由卡片 line-clamp-2 換行省略。
 * （2026-10-18 起移除依關鍵字改寫品名與 12 字截斷：「MEDION 私密淨化凝膠」曾被切成「MEDION」。）
 */
export function sanitizeProductTitle(rawName: string): string {
  if (!rawName) return '';
  return rawName
    .replace(/[\u{1F300}-\u{1F9FF}\u{2600}-\u{26FF}\u{2700}-\u{27BF}]/gu, '')
    .replace(/️/g, '')
    .replace(/^\s*SAENGAK\s*[｜|_\-–—]\s*/i, 'Saengak ')
    .replace(/^\s*LUCISSI\s*[｜|_\-–—]\s*/i, '')
    .replace(/\s*(現貨|_images|_URL|\.jpg|\.png).*$/gi, '')
    .trim();
}

/**
 * 卡片上的一句描述：取 Shopify 商品描述的第一句，移除標點。
 * 只使用 Shopify 實際填寫的文字，不依品名套用預設標語；沒有描述時回傳空字串、卡片不顯示這一行。
 */
export function extractSingleSentenceDescription(product: Product): string {
  return cardDescription(product.description);
}

export default function ProductCard({ product, priority = false }: ProductCardProps) {
  const { isFavorite, toggleFavorite } = useFavorites();
  const isWishlisted = isFavorite(product.id);
  // 圖片載入失敗時不再換成圖庫照片，改為隱藏圖片、只留底色
  const [imageSrc, setImageSrc] = useState(shopifyImageUrl(product.image, PRODUCT_CARD_IMAGE_WIDTH));
  const [hoverSrc, setHoverSrc] = useState(shopifyImageUrl(product.hoverImage || product.image, PRODUCT_CARD_IMAGE_WIDTH));
  // 第二張圖只在滑鼠移入或鍵盤聚焦後才載入，避免列表一次下載兩倍圖片、搶走首屏圖片的頻寬（2026-12-01）；
  // 第二張圖載好之前主圖不淡出，不會閃成空白
  const [hoverRequested, setHoverRequested] = useState(false);
  const [hoverReady, setHoverReady] = useState(false);
  const hasHoverImage = Boolean(hoverSrc) && hoverSrc !== imageSrc;
  const requestHoverImage = () => {
    if (hasHoverImage && !hoverRequested) setHoverRequested(true);
  };
  const isSoldOut = isProductSoldOut(product);
  const isBundle = isBundleProduct(product);
  const compareAt = compareAtPriceLabel(product);

  const displayTitle = sanitizeProductTitle(product.name);
  const singleSentenceDesc = extractSingleSentenceDescription(product);

  const formatTWDPrice = (twdPrice: number) => {
    return `NT$${twdPrice.toLocaleString()}`;
  };

  // 商品頁網址一律用數字 ID（Shopify GID 取最後一段）
  const numericId = typeof product.id === 'string' && product.id.includes('gid://shopify/Product/')
    ? product.id.split('/').pop()
    : product.id;

  // 卡片本身是商品連結；收藏按鈕在連結內，點擊時不觸發導頁，並寫入真實收藏狀態
  const handleWishlistClick = (e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();
    void toggleFavorite({
      id: product.id,
      name: displayTitle || product.name,
      price: product.price,
      image: product.image,
      variantGid: product.variants?.[0]?.id ?? null,
    });
  };

  return (
    <Link
      to={`/product/${numericId}`}
      onMouseEnter={requestHoverImage}
      onFocus={requestHoverImage}
      className="group cursor-pointer flex flex-col h-full bg-white rounded-xl overflow-hidden border border-gray-100/80 hover:shadow-md transition-shadow">
      {/* Product Image - Standardized square (1:1) ratio */}
      <div className="aspect-square bg-gray-50 overflow-hidden mb-3 relative flex items-center justify-center">
        {imageSrc && (
          <img
            src={imageSrc}
            alt={product.name}
            width={600}
            height={600}
            loading={priority ? 'eager' : 'lazy'}
            fetchPriority={priority ? 'high' : 'auto'}
            decoding="async"
            onError={() => setImageSrc('')}
            className={`w-full h-full object-cover object-center ${hoverReady ? 'group-hover:opacity-0' : ''} transition-opacity duration-300 ${isSoldOut ? 'opacity-75 grayscale-30' : ''}`}
          />
        )}
        {hasHoverImage && hoverRequested && (
          <img
            src={hoverSrc}
            alt=""
            aria-hidden="true"
            width={600}
            height={600}
            decoding="async"
            onLoad={() => setHoverReady(true)}
            onError={() => setHoverSrc('')}
            className={`w-full h-full object-cover object-center absolute inset-0 opacity-0 group-hover:opacity-100 transition-opacity duration-300 ${isSoldOut ? 'grayscale-30' : ''}`}
          />
        )}

        {/* Product Labels */}
        <div className="absolute top-2 left-2 flex flex-col gap-1 z-10">
          {isBundle && (
            <span className="bg-brand text-white text-[11px] px-2 py-0.5 font-semibold rounded-xs tracking-wider">
              組合特惠
            </span>
          )}
          {product.isBest && (
            <span className="bg-brand text-white text-xs px-2 py-1 font-medium">BEST</span>
          )}
          {product.isNew && !isBundle && (
            <span className="bg-brand text-white text-xs px-2 py-1 font-medium">NEW</span>
          )}
        </div>

        {/* 已售完 圖層 (第 1 層) */}
        {isSoldOut && (
          <div className="absolute inset-0 bg-black/40 backdrop-blur-[1px] flex items-center justify-center z-20 pointer-events-none">
            <span className="bg-black/80 text-white text-xs md:text-sm px-3.5 py-1.5 rounded-full font-medium tracking-wider shadow-md border border-white/20">
              已售完
            </span>
          </div>
        )}
      </div>

      {/* 產品資訊 - 使用 flex-1 讓內容區域自動填充 */}
      <div className="p-3 sm:p-4 flex flex-col flex-1">
        {/* Content Block with Wishlist */}
        <div className="flex justify-between items-start gap-2 flex-1 pb-3">
          <div className="flex-1 min-w-0 space-y-1.5">
            {/* Product Category */}
            <p className="text-xs text-gray-500">
              {product.productType || '精選商品'}
            </p>

            {/* Product Title - 完整展示 Saengak 品牌與品名，不以省略號截斷 */}
            <h3 className="text-sm md:text-base md:leading-6 font-semibold leading-snug text-brand line-clamp-2 min-h-10" title={displayTitle}>
              {displayTitle}
            </h3>

            {/* Subtitle/Specs - 僅在有合法品牌時呈現，嚴禁內著類商品誤植 SAENGAK */}
            {(() => {
              // 安全解析顯示用品牌名稱：內著／周邊商品絕不可能得到 'SAENGAK'（見 src/lib/brandOwnership.ts）
              const displayVendor = resolveDisplayVendor(
                { productType: product.productType, name: product.name, vendor: product.vendor },
                { allowSaengakFallbackForOwnBrand: false }
              );
              if (!displayVendor) return null;
              return (
                <p className="text-xs sm:text-sm text-brand/80 font-medium">
                  {displayVendor}
                </p>
              );
            })()}

            {product.promotionBadge && (
              <div>
                <span className="inline-block text-[11px] font-semibold text-brand bg-rose-tint px-2 py-0.5 rounded-xs border border-brand/20">
                  {product.promotionBadge}
                </span>
              </div>
            )}

            {/* 一行重點（2026-12-22）：有 Shopify 副標（custom.subtitle，例如「中腰｜雙層底襠｜蝴蝶結腰頭」）就用副標，
                最多兩行；沒有副標才用描述第一句。原本只顯示描述第一句並截成一行，手機上只剩「如水般溫和的濕…」，看不出差別。 */}
            {(product.subtitle || singleSentenceDesc) && (
              <p
                className="text-xs sm:text-sm sm:leading-5 line-clamp-2 leading-relaxed text-gray-500"
                title={product.subtitle || singleSentenceDesc}
                data-testid="product-card-summary"
              >
                {product.subtitle || singleSentenceDesc}
              </p>
            )}

            {/* Price Block */}
            <div className="pt-2">
              <div className="flex flex-col gap-0.5">
                {product.originalPrice && product.originalPrice > product.price ? (
                  <span className={`text-xs sm:text-sm text-gray-500 ${compareAt.struck ? 'line-through' : ''}`}>
                    {compareAt.prefix}{formatTWDPrice(product.originalPrice)}
                  </span>
                ) : (
                  <div className="h-4 sm:h-5"></div>
                )}
                <span className="text-base sm:text-lg font-semibold text-brand">
                  {formatTWDPrice(product.price)}
                </span>
              </div>
            </div>
          </div>

          {/* Wishlist Icon */}
          <button
            type="button"
            onClick={handleWishlistClick}
            aria-pressed={isWishlisted}
            aria-label={isWishlisted ? `從收藏移除 ${product.name}` : `收藏 ${product.name}`}
            className="w-8 h-8 flex items-center justify-center hover:bg-ivory rounded-xs transition-colors cursor-pointer shrink-0"
          >
            <i className={`${isWishlisted ? 'ri-heart-fill text-brand' : 'ri-heart-line text-gray-500'} text-base`}></i>
          </button>
        </div>

        {/* 查看商品（外觀為按鈕，整張卡片已是連結）- 固定在底部 */}
        <span
          className={`add-to-cart-btn mt-auto flex items-center justify-center font-semibold transition-colors ${
            isSoldOut
              ? 'border border-[#D6D0C8] bg-[#F7F6F3] text-[#5C5552] group-hover:bg-[#E5E0D9]'
              : 'border border-[#8A827D] bg-white text-brand group-hover:border-brand group-hover:bg-brand group-hover:text-white'
          }`}
        >
          {isSoldOut ? '已售完・查看詳情' : isBundle ? '查看特惠組合' : '查看商品'}
        </span>
      </div>
    </Link>
  );
}
