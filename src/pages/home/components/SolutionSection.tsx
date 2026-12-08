import EditorialHero from '../../../components/feature/EditorialHero';

import { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { loadHomeProducts } from '../../../lib/homeProducts';
import { deriveCatalogSignals } from '../../../domain/algorithms';
import { compareAtPriceLabel, isBundleProduct, selectSolutionView, type SolutionTab } from '../../../domain/solutionSection';
import { captureExceptionSafe } from '../../../lib/sentry';
import { shopifyImageUrl } from '../../../lib/shopifyImage';
import { isNonSaengakOwnBrandProduct, resolveDisplayVendor } from '../../../lib/brandOwnership';
import { useFavorites } from '../../../contexts/FavoritesContext';

interface Product {
  id: string;
  name: string;
  image: string;
  hoverImage: string;
  price: number;
  originalPrice?: number;
  description: string;
  model?: string;
  discountRate?: number;
  reviews?: number;
  isBest?: boolean;
  isNew?: boolean;
  productType?: string;
  vendor?: string;
  availableForSale?: boolean;
  subtitle?: string;
  promotionBadge?: string;
  tags?: string[];
  variants?: Array<{
    id?: string;
    availableForSale?: boolean;
    quantityAvailable?: number;
  }>;
}

const hasHoverImage = (product: { image: string; hoverImage?: string }) =>
  Boolean(product.hoverImage) && product.hoverImage !== product.image;

export default function SolutionSection() {
  const { isFavorite, toggleFavorite } = useFavorites();
  const [products, setProducts] = useState<Product[]>([]);
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState<SolutionTab>('bundles');
  // 第二張圖（滑鼠移入時顯示）等真的移入或聚焦才載入；手機沒有滑鼠移入，不必下載（2026-12-01）
  const [hoverRequested, setHoverRequested] = useState<Set<string>>(() => new Set());
  const requestHoverImage = (id: string) => {
    setHoverRequested((current) => (current.has(id) ? current : new Set(current).add(id)));
  };
  // 第二張圖載好前主圖不淡出，避免移入瞬間空白
  const [hoverReady, setHoverReady] = useState<Set<string>>(() => new Set());

  useEffect(() => {
    fetchShopifyProducts();
  }, []);

  const isSaengakCareProduct = (p: any) => {
    const title = (p.name || p.title || '').toLowerCase();
    const type = (p.productType || '').toLowerCase();
    const tags: string[] = Array.isArray(p.tags) ? p.tags : [];
    const combined = `${title} ${type} ${tags.join(' ').toLowerCase()}`;

    // 首頁「超值組合」為 P0 級白名單專區，僅能展示 SAENGAK 私密護理品。
    // 先以 brandOwnership 共用模組排除所有內著／舒適穿著／除毛刀／護衣袋／洗衣袋等非 SAENGAK
    // 自有品牌商品，並沿用原本額外排除的「配件」「收腹」關鍵字，維持既有更嚴格的排除範圍不變。
    if (
      isNonSaengakOwnBrandProduct({ title: p.name || p.title, productType: p.productType, tags }) ||
      /(?:配件|收腹)/i.test(combined)
    ) {
      return false;
    }

    // 必須為 SAENGAK 女性私密保養護理系列
    return /(?:清潔露|慕斯|噴霧|濕巾|凝膠|女性護理|深層修護|每日清潔|私密|保養|組合|套裝|組)/i.test(combined);
  };

  const fetchShopifyProducts = async () => {
    setLoading(true);
    try {
      // 取得商品池並嚴格篩選僅限 SAENGAK 護理商品
      const items = await loadHomeProducts();
      const saengakItems = (items || []).filter(isSaengakCareProduct);

      const displayList: Product[] = saengakItems.map((p) => ({
        id: p.id,
        name: p.name || p.title,
        image: p.image,
        hoverImage: p.hoverImage || p.image,
        price: p.price,
        originalPrice: p.originalPrice,
        description: p.description,
        model: p.handle,
        isNew: deriveCatalogSignals({ tags: p.tags }).isNew,
        productType: p.productType || '女性護理',
        vendor: 'SAENGAK',
        availableForSale: p.availableForSale,
        variants: p.variants,
        subtitle: p.subtitle,
        promotionBadge: p.promotionBadge,
        tags: p.tags,
      }));

      setProducts(displayList);
    } catch (err) {
      captureExceptionSafe(err, { source: 'SolutionSection' });
      setProducts([]);
    } finally {
      setLoading(false);
    }
  };

  const calculateDiscountRate = (price: number, originalPrice?: number) => {
    if (!originalPrice || originalPrice <= price) return 0;
    return Math.round(((originalPrice - price) / originalPrice) * 100);
  };

  const productPath = (product: Product) => `/product/${product.id.replace('gid://shopify/Product/', '')}`;

  const view = selectSolutionView(products, activeTab);

  const editorialHero = (
    <EditorialHero
      priority={false}
      image="/images/lucissi-v5/home-wear-banner.webp"
      alt="親膚棉質內著的蝴蝶結、織紋與車縫細節"
      eyebrow="舒適內搭 · EVERYDAY COMFORT"
      headingLevel="h2"
      title="貼身的，更要舒服"
      description="無痕、棉質與生理期內搭，每天貼近肌膚的選擇，回到自己的舒適感受。"
    >
      <div className="mt-7 flex flex-wrap gap-4">
        <Link to="/products?category=舒適內搭" className="bg-brand px-6 py-3 text-sm font-semibold text-white">探索舒適內搭</Link>
        <a href="/community" className="border border-brand/30 px-6 py-3 text-sm font-semibold text-brand">了解更多</a>
      </div>
    </EditorialHero>
  );

  if (!loading && view.products.length === 0) {
    return editorialHero;
  }

  return (
    <>
      <section className="py-16 px-4" style={{ backgroundColor: '#ECE8E2' }}>
        <div className="max-w-7xl mx-auto">
          <div className="text-center mb-12">
            <div className="flex items-center justify-center gap-4 mb-4">
              <h2 className="text-3xl md:text-4xl font-bold text-gray-900" style={{ fontFamily: "Noto Sans TC, sans-serif" }}>
                {view.heading}
              </h2>
            </div>
            <p className="text-lg text-gray-600 max-w-3xl mx-auto mb-8" style={{ fontFamily: "Noto Sans TC, sans-serif" }}>
              精選清潔、保濕與舒緩護理，為每天的私密日常，多一點舒適與自在。
            </p>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-4 items-start">
            {/* 左側圖片 */}
            <div className="relative lg:sticky lg:top-32 lg:self-start">
              <div className="aspect-4/5 overflow-hidden">
                <img
                  src="/images/lucissi-v5/home-solution-portrait.webp"
                  alt="手持 Saengak 修護噴霧的日常護理情境"
                  className="w-full h-full object-cover object-center"
                />
                <div
                  className="absolute inset-0 bg-linear-to-t/srgb from-black/20 via-transparent to-transparent"
                  style={{ height: '85%', bottom: 0, top: 'auto' }}
                ></div>
                <div className="absolute bottom-8 left-8 text-white">
                  <h3 className="text-2xl font-bold mb-2" style={{ fontFamily: "Noto Sans TC, sans-serif" }}>
                    純淨呵護方案
                  </h3>
                  <p className="text-sm opacity-90" style={{ fontFamily: "Noto Sans TC, sans-serif" }}>
                    溫和潔淨與深層修護推薦
                  </p>
                </div>
              </div>
            </div>

            {/* 右側產品網格 */}
            <div className="space-y-6">
              {/* 分類切換按鈕 */}
              <div className="flex items-center justify-between flex-wrap gap-2 pb-2 border-b border-[#D5C2C0]">
                <span className="text-xs sm:text-sm font-bold text-brand tracking-wider">
                  {view.label}
                </span>

                {view.showTabs && (
                <div className="inline-flex bg-white/80 p-1 rounded-xl border border-gray-200/60 text-xs sm:text-sm">
                  <button
                    onClick={() => setActiveTab('bundles')}
                    className={`px-3 py-1.5 rounded-lg transition-all font-semibold flex items-center gap-1.5 cursor-pointer ${
                      activeTab === 'bundles'
                        ? 'bg-brand text-white'
                        : 'text-gray-600 hover:text-gray-900'
                    }`}
                  >
                    <span>✨ 超值優惠組</span>
                    <span className={`text-[10px] px-1.5 py-0.2 rounded-full ${activeTab === 'bundles' ? 'bg-white/20 text-white' : 'bg-gray-100 text-gray-600'}`}>
                      {view.bundles.length}
                    </span>
                  </button>
                  <button
                    onClick={() => setActiveTab('singles')}
                    className={`px-3 py-1.5 rounded-lg transition-all font-semibold flex items-center gap-1.5 cursor-pointer ${
                      activeTab === 'singles'
                        ? 'bg-brand text-white'
                        : 'text-gray-600 hover:text-gray-900'
                    }`}
                  >
                    <span>經典單品</span>
                    <span className={`text-[10px] px-1.5 py-0.2 rounded-full ${activeTab === 'singles' ? 'bg-white/20 text-white' : 'bg-gray-100 text-gray-600'}`}>
                      {view.singles.length}
                    </span>
                  </button>
                  <button
                    onClick={() => setActiveTab('all')}
                    className={`px-3 py-1.5 rounded-lg transition-all font-semibold cursor-pointer ${
                      activeTab === 'all'
                        ? 'bg-brand text-white'
                        : 'text-gray-600 hover:text-gray-900'
                    }`}
                  >
                    全部 ({view.products.length})
                  </button>
                </div>
                )}
              </div>

              {loading ? (
                <div className="h-96 flex items-center justify-center">
                  <div className="text-center">
                    <div className="inline-block animate-spin h-8 w-8 border-b-2 border-gray-900"></div>
                    <p className="mt-2 text-gray-600">重新載入產品中...</p>
                  </div>
                </div>
              ) : (
                <div className="grid grid-cols-2 gap-4" data-product-shop>
                  {view.displayed.map((product) => {
                    const discountRate = calculateDiscountRate(product.price, product.originalPrice);

                    return (
                      <Link
                        key={product.id}
                        to={productPath(product)}
                        onMouseEnter={() => requestHoverImage(product.id)}
                        onFocus={() => requestHoverImage(product.id)}
                        className="group cursor-pointer bg-white rounded-xl overflow-hidden border border-gray-100/80 flex flex-col h-full hover:shadow-md transition-shadow"
                        data-product-shop
                      >
                        {/* Product Image - Standardized square (1:1) ratio */}
                        <div className="aspect-square bg-gray-50 overflow-hidden mb-3 relative flex items-center justify-center">
                          {/* Shopify 原圖可達數千像素，卡片只需約 300px 寬，取 600px 給高解析度螢幕（同 ProductCard） */}
                          <img
                            src={shopifyImageUrl(product.image, 600)}
                            alt={product.name}
                            loading="lazy"
                            decoding="async"
                            className={`w-full h-full object-cover object-center ${hoverReady.has(product.id) ? 'group-hover:opacity-0' : ''} transition-opacity duration-300`}
                          />
                          {hasHoverImage(product) && hoverRequested.has(product.id) && (
                            <img
                              src={shopifyImageUrl(product.hoverImage, 600)}
                              alt=""
                              aria-hidden="true"
                              decoding="async"
                              onLoad={() => setHoverReady((current) => new Set(current).add(product.id))}
                              className={`w-full h-full object-cover object-center absolute inset-0 opacity-0 group-hover:opacity-100 transition-opacity duration-300`}
                            />
                          )}
                          {/* Labels */}
                          <div className="absolute top-2 left-2 flex flex-col gap-1 z-10">
                            {isBundleProduct(product) && (
                              <span className="bg-brand text-white text-[11px] px-2 py-0.5 font-bold rounded-sm tracking-wider">
                                組合特惠
                              </span>
                            )}
                            {product.isBest && (
                              <span className="bg-brand text-white text-xs px-2 py-1 font-medium">BEST</span>
                            )}
                            {product.isNew && !isBundleProduct(product) && (
                              <span className="bg-brand text-white text-xs px-2 py-1 font-medium">NEW</span>
                            )}
                          </div>
                        </div>

                        {/* Product Info */}
                        <div className="space-y-2 p-4 flex flex-col flex-1">
                          <div className="flex justify-between items-start gap-2 flex-1" style={{ paddingTop: 'calc(0.5cm - 0.15cm)', paddingBottom: 'calc(0.5cm - 0.15cm)' }}>
                            <div className="flex-1 space-y-1">
                              <p className="text-xs text-gray-500" style={{ fontFamily: "Noto Sans TC, sans-serif" }}>
                                {product.productType || '女性護理'}
                              </p>
                              <h3 className="text-base font-semibold line-clamp-2 leading-tight mb-2" style={{ fontFamily: "Noto Sans TC, sans-serif", color: "#5B3D48" }}>
                                {product.name}
                              </h3>
                              {(() => {
                                // 安全解析顯示用品牌名稱：內著／周邊商品絕不可能得到 'SAENGAK'（見 src/lib/brandOwnership.ts）
                                const displayVendor = resolveDisplayVendor(
                                  { productType: product.productType, name: product.name, vendor: product.vendor },
                                  { allowSaengakFallbackForOwnBrand: false }
                                );
                                if (!displayVendor) return null;
                                return (
                                  <p className="text-xs mb-1" style={{ fontFamily: "Noto Sans TC, sans-serif", color: "#5B3D48" }}>
                                    {displayVendor}
                                  </p>
                                );
                              })()}
                              {product.promotionBadge && (
                                <div className="mb-1.5">
                                  <span className="inline-block text-[11px] font-bold text-[#8C3A4D] bg-[#F5E6E8] px-2 py-0.5 rounded-sm border border-[#EAC9CE]">
                                    {product.promotionBadge}
                                  </span>
                                </div>
                              )}
                              {product.subtitle && (
                                <p className="text-[11px] text-gray-500 line-clamp-1 mb-1 font-medium">
                                  {product.subtitle}
                                </p>
                              )}
                              <p className="text-sm line-clamp-3 leading-relaxed" style={{ fontFamily: "Noto Sans TC, sans-serif", color: "#5C5552" }}>
                                {product.description}
                              </p>
                            </div>

                            {(() => {
                              const wishlisted = isFavorite(product.id);
                              return (
                                <button
                                  type="button"
                                  aria-pressed={wishlisted}
                                  aria-label={wishlisted ? `從收藏移除 ${product.name}` : `收藏 ${product.name}`}
                                  onClick={(e) => {
                                    // 收藏按鈕在商品連結內，點擊時不導頁，並同步寫入收藏
                                    e.preventDefault();
                                    e.stopPropagation();
                                    void toggleFavorite({
                                      id: product.id,
                                      name: product.name,
                                      price: product.price,
                                      image: product.image,
                                      variantGid: product.variants?.[0]?.id ?? null,
                                    });
                                  }}
                                  className="w-6 h-6 flex items-center justify-center hover:bg-gray-100 rounded-sm transition-colors cursor-pointer shrink-0"
                                >
                                  <i className={`${wishlisted ? 'ri-heart-fill text-brand' : 'ri-heart-line text-gray-500'} text-sm`}></i>
                                </button>
                              );
                            })()}
                          </div>

                          {/* Price Block */}
                          <div className="space-y-1">
                            <div className="flex items-center justify-between">
                              <div className="flex flex-col gap-1">
                                {product.originalPrice && product.originalPrice > product.price ? (
                                  <span className={`text-sm text-gray-500 ${compareAtPriceLabel(product).struck ? 'line-through' : ''}`} style={{ fontFamily: "Noto Sans TC, sans-serif" }}>
                                    {compareAtPriceLabel(product).prefix}NT${product.originalPrice.toLocaleString()}
                                  </span>
                                ) : (
                                  <div className="h-5"></div>
                                )}
                                <div className="flex items-center gap-2">
                                  {discountRate > 0 ? (
                                    <span className="text-base sm:text-lg font-bold" style={{ fontFamily: "Noto Sans TC, sans-serif", color: "#5B3D48" }}>-{discountRate}%</span>
                                  ) : null}
                                  <span className="text-base sm:text-lg font-bold" style={{ fontFamily: "Noto Sans TC, sans-serif", color: "#5B3D48" }}>
                                    NT${product.price.toLocaleString()}
                                  </span>
                                </div>
                              </div>
                            </div>
                          </div>

                          {/* 查看商品（外觀為按鈕，整張卡片已是連結） */}
                          <span
                            className="add-to-cart-btn mt-auto cursor-pointer flex items-center justify-center"
                            style={{
                              backgroundColor: '#ECE8E2',
                              color: '#2A2725',
                              fontFamily: "Noto Sans TC, sans-serif"
                            }}
                            onMouseEnter={(e) => {
                              e.currentTarget.style.backgroundColor = '#5B3D48';
                              e.currentTarget.style.color = '#FFFFFF';
                            }}
                            onMouseLeave={(e) => {
                              e.currentTarget.style.backgroundColor = '#ECE8E2';
                              e.currentTarget.style.color = '#2A2725';
                            }}
                          >
                            {isBundleProduct(product) ? '查看特惠組合' : '查看商品'}
                          </span>
                        </div>
                      </Link>
                    );
                  })}
                </div>
              )}
            </div>
          </div>
        </div>
      </section>

      {editorialHero}
    </>
  );
}
