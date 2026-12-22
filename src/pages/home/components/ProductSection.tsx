
import { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import ProductCard from '../../../components/feature/ProductCard';
import {
  getShopifyProductsByIds,
  isFeaturedShopifyProduct,
  type ShopifyProduct,
} from '../../../lib/shopify';
import { deriveCatalogSignals, sortAvailableFirst } from '../../../domain/algorithms';
import { selectFeaturedProducts } from '../../../domain/featuredProducts';
import { captureExceptionSafe } from '../../../lib/sentry';
import { loadHomeProducts } from '../../../lib/homeProducts';

interface Product {
  id: string;
  name: string;
  image: string;
  hoverImage: string;
  price: number;
  originalPrice?: number;
  description: string;
  /** Shopify custom.subtitle，卡片上的一行重點 */
  subtitle?: string;
  model?: string;
  discountRate?: number;
  reviews?: number;
  isBest?: boolean;
  isNew?: boolean;
  availableForSale?: boolean;
  variants?: Array<{
    id?: string;
    availableForSale?: boolean;
    quantityAvailable?: number;
  }>;
}

interface ProductSectionProps {
  title: string;
  subtitle?: string;
  shopifyProductIds?: string[];
}

export default function ProductSection({ title, subtitle, shopifyProductIds }: ProductSectionProps) {
  const [allProducts, setAllProducts] = useState<Product[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    fetchProducts();
  }, [shopifyProductIds]);

  const fetchProducts = async () => {
    setLoading(true);
    setError(null);
    try {
      let items: ShopifyProduct[] = [];
      if (shopifyProductIds && shopifyProductIds.length > 0) {
        items = await getShopifyProductsByIds(shopifyProductIds);
      }
      
      if (!items || items.length === 0) {
        items = await loadHomeProducts();
      }

      // 首頁精選產品：優先放有貨的 featured / 精選 標籤商品，並結合 SAENGAK 核心保養品
      if (!shopifyProductIds || shopifyProductIds.length === 0) {
        items = selectFeaturedProducts(items, isFeaturedShopifyProduct);
      }

      if (items && items.length > 0) {
        setAllProducts(sortAvailableFirst(items.map((p) => ({
          id: p.id,
          name: p.name || p.title,
          image: p.image,
          hoverImage: p.hoverImage || p.image,
          price: p.price,
          originalPrice: p.originalPrice,
          description: p.description,
          subtitle: p.subtitle,
          model: p.handle,
          productType: p.productType,
          vendor: p.vendor,
          tags: p.tags,
          isNew: deriveCatalogSignals({ tags: p.tags }).isNew,
          availableForSale: p.availableForSale,
          variants: p.variants,
        }))));
      } else {
        setAllProducts([]);
      }
    } catch (err) {
      captureExceptionSafe(err, { source: 'ProductSection' });
      setAllProducts([]);
      setError('目前無法載入商品，請稍後再試。');
    } finally {
      setLoading(false);
    }
  };

  const handleRefresh = () => {
    fetchProducts();
  };

  return (
    <section className="py-16 px-4 bg-white">
      <div className="max-w-7xl mx-auto">
        {/* 標題區域 */}
        <div className="text-center mb-12">
          <div className="flex items-center justify-center gap-4 mb-4">
            <h2 className="text-3xl md:text-4xl font-bold text-gray-900" style={{ fontFamily: "Noto Sans TC, sans-serif" }}>
              {title}
            </h2>
          </div>
          {subtitle && (
            <p className="text-lg text-gray-600 max-w-2xl mx-auto" style={{ fontFamily: "Noto Sans TC, sans-serif" }}>
              {subtitle}
            </p>
          )}
        </div>

        {/* 載入狀態 */}
        {loading && (
          <div className="text-center py-8">
            <div className="inline-block animate-spin rounded-full h-8 w-8 border-b-2 border-gray-900"></div>
            <p className="mt-2 text-gray-600">載入產品中...</p>
          </div>
        )}

        {/* 錯誤狀態 */}
        {error && !loading && (
          <div className="text-center py-8">
            <div className="bg-red-50 border border-red-200 rounded-lg p-4 max-w-md mx-auto">
              <i className="ri-error-warning-line text-red-500 text-2xl mb-2"></i>
              <p className="text-red-700 mb-2">載入產品時發生錯誤</p>
              <p className="text-red-600 text-sm mb-4">{error}</p>
              <button
                onClick={handleRefresh}
                className="px-4 py-2 bg-red-600 text-white rounded-sm hover:bg-red-700 transition-colors"
              >
                重新載入
              </button>
            </div>
          </div>
        )}

        {/* 產品網格 - 手機 2 欄、桌機 4 欄 */}
        {!loading && !error && allProducts.length > 0 && (
          <>
            <div className="grid grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-3 sm:gap-4 lg:gap-6" data-product-shop>
              {allProducts.map((product) => (
                <ProductCard key={product.id} product={product} />
              ))}
            </div>
            <div className="mt-10 text-center">
              <Link
                to="/products"
                className="inline-flex min-h-11 items-center gap-2 rounded-xs border border-brand px-7 py-2.5 text-sm font-semibold tracking-[0.06em] text-brand transition-colors hover:bg-brand hover:text-white"
              >
                查看全部商品
                <span aria-hidden="true">→</span>
              </Link>
            </div>
          </>
        )}

        {/* 如果沒有產品顯示提示 */}
        {!loading && !error && allProducts.length === 0 && (
          <div className="text-center py-8">
            <div className="bg-gray-50 border border-gray-200 rounded-lg p-8 max-w-md mx-auto">
              <i className="ri-shopping-bag-line text-gray-400 text-4xl mb-4"></i>
              <p className="text-gray-500 mb-4">暫無產品資料</p>
              <p className="text-gray-500 text-sm mb-4">請檢查網絡連接或稍後再試</p>
              <button
                onClick={handleRefresh}
                className="px-4 py-2 bg-brand text-white rounded-sm hover:bg-brand transition-colors"
              >
                重新載入
              </button>
            </div>
          </div>
        )}


      </div>
    </section>
  );
}
