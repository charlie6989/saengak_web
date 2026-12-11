import EditorialHero from '../../../components/feature/EditorialHero';
import ProductCard from '../../../components/feature/ProductCard';

import { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { loadHomeProducts } from '../../../lib/homeProducts';
import { deriveCatalogSignals } from '../../../domain/algorithms';
import { selectSolutionView, type SolutionTab } from '../../../domain/solutionSection';
import { captureExceptionSafe } from '../../../lib/sentry';
import { isNonSaengakOwnBrandProduct } from '../../../lib/brandOwnership';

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

export default function SolutionSection() {
  const [products, setProducts] = useState<Product[]>([]);
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState<SolutionTab>('bundles');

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
        <Link to="/community" className="border border-brand/30 px-6 py-3 text-sm font-semibold text-brand">了解更多</Link>
      </div>
    </EditorialHero>
  );

  if (!loading && view.products.length === 0) {
    return editorialHero;
  }

  return (
    <>
      <section className="py-16 px-4 bg-blush">
        <div className="max-w-7xl mx-auto">
          <div className="text-center mb-12">
            <div className="flex items-center justify-center gap-4 mb-4">
              <h2 className="text-3xl md:text-4xl font-bold text-gray-900">
                {view.heading}
              </h2>
            </div>
            <p className="text-lg text-gray-600 max-w-3xl mx-auto mb-8">
              精選清潔、保濕與舒緩護理，為每天的私密日常，多一點舒適與自在。
            </p>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 items-start">
            {/* 左側圖片 */}
            <div className="relative lg:sticky lg:top-32 lg:self-start">
              <div className="aspect-4/5 overflow-hidden">
                <img
                  src="/images/lucissi-v5/home-solution-portrait.webp"
                  alt="手持 Saengak 修護噴霧的日常護理情境"
                  loading="lazy"
                  className="w-full h-full object-cover object-center"
                />
                <div
                  className="absolute inset-0 bg-linear-to-t/srgb from-black/20 via-transparent to-transparent"
                  style={{ height: '85%', bottom: 0, top: 'auto' }}
                ></div>
                <div className="absolute bottom-8 left-8 text-white">
                  <h3 className="text-2xl font-bold mb-2">
                    純淨呵護方案
                  </h3>
                  <p className="text-sm opacity-90">
                    溫和潔淨與深層修護推薦
                  </p>
                </div>
              </div>
            </div>

            {/* 右側產品網格：共用 ProductCard 維持全站卡片、收藏與價格一致 */}
            <div className="space-y-6">
              {/* 分類切換按鈕 */}
              <div className="flex items-center justify-between flex-wrap gap-2 pb-2 border-b border-[#D5C2C0]">
                <span className="text-xs sm:text-sm font-bold text-brand tracking-wider">
                  {view.label}
                </span>

                {view.showTabs && (
                <div className="inline-flex bg-white/80 p-1 rounded-xs border border-border text-xs sm:text-sm">
                  <button
                    type="button"
                    onClick={() => setActiveTab('bundles')}
                    className={`px-3 py-1.5 rounded-xs transition-colors font-semibold flex items-center gap-1.5 cursor-pointer ${
                      activeTab === 'bundles'
                        ? 'bg-brand text-white'
                        : 'text-gray-600 hover:text-gray-900'
                    }`}
                  >
                    <span>超值優惠組</span>
                    <span className={`text-[10px] px-1.5 py-0.5 rounded-full ${activeTab === 'bundles' ? 'bg-white/20 text-white' : 'bg-gray-100 text-gray-600'}`}>
                      {view.bundles.length}
                    </span>
                  </button>
                  <button
                    type="button"
                    onClick={() => setActiveTab('singles')}
                    className={`px-3 py-1.5 rounded-xs transition-colors font-semibold flex items-center gap-1.5 cursor-pointer ${
                      activeTab === 'singles'
                        ? 'bg-brand text-white'
                        : 'text-gray-600 hover:text-gray-900'
                    }`}
                  >
                    <span>經典單品</span>
                    <span className={`text-[10px] px-1.5 py-0.5 rounded-full ${activeTab === 'singles' ? 'bg-white/20 text-white' : 'bg-gray-100 text-gray-600'}`}>
                      {view.singles.length}
                    </span>
                  </button>
                  <button
                    type="button"
                    onClick={() => setActiveTab('all')}
                    className={`px-3 py-1.5 rounded-xs transition-colors font-semibold cursor-pointer ${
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
                    <div className="inline-block animate-spin rounded-full h-8 w-8 border-b-2 border-brand"></div>
                    <p className="mt-2 text-gray-600">重新載入產品中...</p>
                  </div>
                </div>
              ) : (
                <div className="grid grid-cols-2 gap-3 sm:gap-4" data-product-shop>
                  {view.displayed.map((product) => (
                    <ProductCard key={product.id} product={product} />
                  ))}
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
