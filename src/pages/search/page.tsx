import { useState, useEffect, useRef } from 'react';
import { useSearchParams } from 'react-router-dom';
import { AnimatePresence, motion } from "framer-motion";
import Header from '../../components/feature/Header';
import EditorialHero from '../../components/feature/EditorialHero';
import Footer from '../../components/feature/Footer';
import ProductCard from '../../components/feature/ProductCard';
import { useShopifyCollectionProducts } from '../../hooks/useShopifyCollections';
import { useShopifyProductsByTag } from '../../hooks/useShopifyTags';
import type { Product } from '../../mocks/products';
import { calculateSearchScore, deriveCatalogSignals, matchesVariantOption, paginateItems, sortAvailableFirst } from '../../domain/algorithms';
import { loadProductList, takeProductListPrefetch } from '../../lib/productListPrefetch';
import { formatPageTitle, productListingTitle } from '../../lib/pageTitle';
import { captureExceptionSafe } from '../../lib/sentry';
import PillarArticles from '../../components/feature/PillarArticles';
import { CARE_PILLARS, PRODUCT_TYPE_SUBCATEGORIES, SUBCATEGORY_DESCRIPTIONS, belongsToCarePillar, classifyCarePillar, findCarePillarByName, matchesCareSubcategory, resolveCategoryLink } from '../../content/carePillars';

export default function Search() {
  const [searchParams] = useSearchParams();
  const productListRef = useRef<HTMLDivElement>(null);
  const [products, setProducts] = useState<Product[]>([]);
  const [loading, setLoading] = useState(true);
  const [loadFailed, setLoadFailed] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedCategories, setSelectedCategories] = useState<string[]>([]);
  const [sortBy, setSortBy] = useState('最受歡迎');
  const [priceRange, setPriceRange] = useState<[number, number]>([0, 200000]);
  const [selectedBrands, setSelectedBrands] = useState<string[]>([]);
  const [isFilterOpen, setIsFilterOpen] = useState(false);
  const [isSortOpen, setIsSortOpen] = useState(false);
  const [currentPage, setCurrentPage] = useState(1);
  const [loadingMethod, setLoadingMethod] = useState<'default' | 'collection' | 'tag'>('default');

  // 新增篩選狀態 - 改為多選
  const [selectedUsages, setSelectedUsages] = useState<string[]>([]);
  const [selectedSizes, setSelectedSizes] = useState<string[]>([]);
  const [selectedColors, setSelectedColors] = useState<string[]>([]);
  const [expandedSections, setExpandedSections] = useState<{ [key: string]: boolean }>({
    category: true,
    usage: true,
    size: false,
    color: false
  });

  // Shopify hooks
  const { collection, products: collectionProducts } = useShopifyCollectionProducts();
  const { products: tagProducts } = useShopifyProductsByTag();

  // 從 URL 參數讀取分類和搜尋字串 (支援 query, q, keyword, search 並處理 all)
  const rawCategory = searchParams.get('category') || '';
  // 舊分類網址（私密護理、貼身穿著、身體保養、肌膚保養、輕盈運動…）解析到目前的照護入口與預選子分類
  const isAllCategory = rawCategory.trim().toLowerCase() === 'all';
  const categoryLink = resolveCategoryLink(isAllCategory ? '' : rawCategory.trim());
  const category = categoryLink.category;
  const legacySubcategory = categoryLink.subcategory;
  const activePillar = findCarePillarByName(category);

  const rawQuery =
    searchParams.get('q') ||
    searchParams.get('query') ||
    searchParams.get('keyword') ||
    searchParams.get('search') ||
    '';
  const q = rawQuery.trim().toLowerCase() === 'all' ? '' : rawQuery.trim();

  const collectionHandle = searchParams.get('collection') || '';
  const tag = searchParams.get('tag') || '';

  const categories = CARE_PILLARS.map((pillar) => pillar.name);
  const [activeSubcategory, setActiveSubcategory] = useState('');


  // 新增篩選選項
  const usageOptions = [
    '日常護理',
    '生理期護理',
    '運動時穿著',
    '睡眠時穿著',
    '特殊場合',
    '敏感肌適用'
  ];

  const sizeOptions = [
    'XS',
    'S',
    'M',
    'L',
    'XL',
    'XXL',
    'Free Size'
  ];

  const colorOptions = [
    '黑色',
    '白色',
    '膚色',
    '粉色',
    '灰色',
    '藍色',
    '紫色'
  ];

  const sortOptions = [
    '相關性',
    '最受歡迎',
    '回饋數',
    '最新上架',
    '價格低到高',
    '價格高到低'
  ];

  // 載入產品數據
  useEffect(() => {
    const loadProducts = async () => {
      try {
        // 統一載入 Shopify Storefront 所有真實商品
        console.log('Loading products from Shopify (default all)...');
        setLoadingMethod('default');

        // 進站就是列表頁時，main.tsx 已先發出同一個請求，這裡直接接手。
        const items = await (takeProductListPrefetch() ?? loadProductList());
        if (items && items.length > 0) {
          const transformedProducts = items.map((product) => ({
            id: product.id,
            name: product.name || product.title,
            description: product.description,
            image: product.image,
            hoverImage: product.hoverImage || product.image,
            price: product.price,
            originalPrice: product.originalPrice,
            model: product.handle,
            variants: product.variants,
            availableForSale: product.availableForSale,
            ...deriveCatalogSignals(product),
            tags: product.tags || [],
            productType: product.productType || '',
            vendor: product.vendor || ''
          }));

          setProducts(transformedProducts);
          console.log('Products set:', transformedProducts.length);
        } else {
          setProducts([]);
        }
      } catch (error) {
        console.error('Error loading products:', error);
        captureExceptionSafe(error, { source: 'SearchPage' });
        setProducts([]);
        setLoadFailed(true);
      } finally {
        setLoading(false);
      }
    };

    loadProducts();
  }, []);

  // 監聽不同數據源的產品變化
  useEffect(() => {
    if (loadingMethod === 'collection' && collectionProducts.length > 0) {
      const transformedProducts = collectionProducts.map((product: any) => ({
        id: product.id,
        name: product.name || product.title,
        description: product.description,
        image: product.image,
        hoverImage: product.hoverImage || product.image,
        price: product.price,
        originalPrice: product.originalPrice,
        model: product.handle,
        variants: product.variants,
        availableForSale: product.availableForSale,
        ...deriveCatalogSignals(product),
        tags: product.tags || [],
        productType: product.productType || '',
        vendor: product.vendor || ''
      }));
      setProducts(transformedProducts);
      setLoading(false);
    }
  }, [collectionProducts, loadingMethod]);

  useEffect(() => {
    if (loadingMethod === 'tag') {
      if (tagProducts.length > 0) {
        const transformedProducts = tagProducts.map((product: any) => ({
          id: product.id,
          name: product.name || product.title,
          description: product.description,
          image: product.image,
          hoverImage: product.hoverImage || product.image,
          price: product.price,
          originalPrice: product.originalPrice,
          model: product.handle,
          variants: product.variants,
          availableForSale: product.availableForSale,
          ...deriveCatalogSignals(product),
          tags: product.tags || [],
          productType: product.productType || '',
          vendor: product.vendor || ''
        }));
        setProducts(transformedProducts);
        setLoading(false);
      }
    }
  }, [tagProducts, loadingMethod]);

  // 監聽 URL 參數變化並更新狀態
  useEffect(() => {
    console.log('URL 參數變化 - category:', category, 'q:', q, 'collection:', collectionHandle, 'tag:', tag);

    // 重置所有篩選
    setSelectedCategories(category ? [category] : []);
    setActiveSubcategory(legacySubcategory);
    setSelectedUsages([]);
    setSelectedSizes([]);
    setSelectedColors([]);
    setSelectedBrands([]);
    setPriceRange([0, 200000]);
    setSearchQuery(q || '');
    setSortBy('最受歡迎');
  }, [category, legacySubcategory, q, collectionHandle, tag]);

  // 🆕 Filter 開啟時鎖 body 捲動
  useEffect(() => {
    document.body.classList.toggle("no-scroll", isFilterOpen);
    return () => document.body.classList.remove("no-scroll");
  }, [isFilterOpen]);

  // 切換展開狀態
  const toggleSection = (section: string) => {
    setExpandedSections(prev => ({
      ...prev,
      [section]: !prev[section]
    }));
  };

  // 處理多選邏輯
  const handleCategoryToggle = (category: string) => {
    setSelectedCategories(prev =>
      prev.includes(category)
        ? prev.filter(c => c !== category)
        : [...prev, category]
    );
  };

  const handleUsageToggle = (usage: string) => {
    setSelectedUsages(prev =>
      prev.includes(usage)
        ? prev.filter(u => u !== usage)
        : [...prev, usage]
    );
  };

  const handleSizeToggle = (size: string) => {
    setSelectedSizes(prev =>
      prev.includes(size)
        ? prev.filter(s => s !== size)
        : [...prev, size]
    );
  };

  const handleColorToggle = (color: string) => {
    setSelectedColors(prev =>
      prev.includes(color)
        ? prev.filter(c => c !== color)
        : [...prev, color]
    );
  };

  const handleBrandToggle = (brand: string) => {
    setSelectedBrands(prev =>
      prev.includes(brand)
        ? prev.filter(b => b !== brand)
        : [...prev, brand]
    );
  };

  const clearAllFilters = () => {
    setSelectedCategories([]);
    setActiveSubcategory('');
    setSelectedUsages([]);
    setSelectedSizes([]);
    setSelectedColors([]);
    setPriceRange([0, 200000]);
    setSelectedBrands([]);
    setSortBy('最受歡迎');
    setSearchQuery('');
  };

  const filteredProducts = products.filter(product => {
    const matchesSearch = !searchQuery || calculateSearchScore(product, searchQuery) > 0;

    // 精準分類比對邏輯 (避免單字拆解導致全品項誤判)
    const matchesCategory = selectedCategories.length === 0 ||
      selectedCategories.some(catName => {
        // 照護入口：以共用分類判斷，關鍵字優先（除毛刀→私密保養、護衣袋與運動內衣→舒適內搭），生理期照護跨分類
        const pillar = findCarePillarByName(catName);
        if (pillar) return belongsToCarePillar(product, pillar.id);
        const parentPillar = CARE_PILLARS.find((item) => item.subcategories.includes(catName));
        if (parentPillar && !PRODUCT_TYPE_SUBCATEGORIES.includes(catName)) {
          return belongsToCarePillar(product, parentPillar.id) && matchesCareSubcategory(product, catName);
        }
        if (parentPillar && classifyCarePillar(product) !== 'intimate') return false;
        const catNorm = catName.trim().toLowerCase();
        const pType = (product.productType || '').trim().toLowerCase();
        const pName = (product.name || '').toLowerCase();
        const pTags = (product.tags || []).map(t => t.toLowerCase());

        // The new clothing category excludes care tools and laundry accessories even if tagged as wear.
        if (catName === '貼身穿著' && /除毛刀|護衣袋|洗衣袋|清洗袋/.test(pName)) return false;

        // 1. 若 productType 完全相符，或 tags 包含該分類字串
        if (pType === catNorm || pTags.includes(catNorm)) {
          return true;
        }

        // 2. 依具體業務分類進行精確關鍵詞/類型比對 (若商品具備明確的互斥主要 productType 則優先排除)
        switch (catName) {
          case '貼身穿著':
          case '舒適穿著':
          case '生理褲':
          case '抗菌無痕內褲':
          case '超薄無痕內褲':
          case '無痕收腹內褲':
          case '舒適純棉內褲': {
            if (pType && pType !== '舒適穿著' && ['每日清潔', '女性護理', '深層修護'].includes(pType)) return false;
            const wearTypes = ['舒適穿著', '內褲', '生理褲', '棉質內褲', '無痕內褲', '收腹內褲', '內著'];
            const wearKeywords = ['內褲', '生理褲', '防漏褲', '安全褲', '棉質內褲', '無痕內褲', '收腹內褲', '生理內褲', '平口褲', '三角褲', 'underwear', 'panties'];
            if (wearTypes.some(wt => pType.includes(wt.toLowerCase()))) return true;
            if (pTags.some(tag => wearKeywords.some(kw => tag.includes(kw)))) return true;
            if (wearKeywords.some(kw => pName.includes(kw))) return true;
            return false;
          }
          case '每日清潔': {
            if (pType && pType !== '每日清潔' && ['舒適穿著', '女性護理', '深層修護'].includes(pType)) return false;
            const cleanTypes = ['每日清潔', '清潔用品', '清潔護理', '清潔'];
            const cleanKeywords = ['清洗護衣袋', '護衣袋', '除毛刀', '清潔液', '洗劑', '潔面', '清洗劑', '沐浴露', 'cleanser', 'wash'];
            if (cleanTypes.some(ct => pType.includes(ct.toLowerCase()))) return true;
            if (pTags.some(tag => cleanKeywords.some(kw => tag.includes(kw)))) return true;
            if (cleanKeywords.some(kw => pName.includes(kw))) return true;
            return false;
          }
          case '女性護理':
          case '益生菌私密舒緩凝膠': {
            if (pType && pType !== '女性護理' && ['舒適穿著', '每日清潔', '深層修護'].includes(pType)) return false;
            const careTypes = ['女性護理', '私密護理', '凝膠'];
            const careKeywords = ['舒緩修護凝膠', '護理凝膠', '私密凝膠', '女性凝膠', '益生菌凝膠', '私密保養', '私密舒緩', 'feminine'];
            if (careTypes.some(ct => pType.includes(ct.toLowerCase()))) return true;
            if (pTags.some(tag => careKeywords.some(kw => tag.includes(kw)))) return true;
            if (careKeywords.some(kw => pName.includes(kw))) return true;
            return false;
          }
          case '深層修護': {
            if (pType && pType !== '深層修護' && ['舒適穿著', '每日清潔', '女性護理'].includes(pType)) return false;
            const repairTypes = ['深層修護', '精華修護', '修復'];
            const repairKeywords = ['深層修護', '修護精華', '修復精華', '滋養修護', '清潔露', 'repair', 'treatment'];
            if (repairTypes.some(rt => pType.includes(rt.toLowerCase()))) return true;
            if (pTags.some(tag => repairKeywords.some(kw => tag.includes(kw)))) return true;
            if (repairKeywords.some(kw => pName.includes(kw))) return true;
            return false;
          }
          default:
            // 完整詞彙匹配（長度 >= 2，絕不單字拆解）
            if (catNorm.length >= 2) {
              if (pType.includes(catNorm) || pTags.some(t => t.includes(catNorm)) || pName.includes(catNorm)) {
                return true;
              }
            }
            return false;
        }
      });

    const matchesUsage = selectedUsages.length === 0 ||
      selectedUsages.some(usage =>
        product.name.includes(usage) || product.description.includes(usage)
      );
    const matchesSize = selectedSizes.length === 0 ||
      selectedSizes.some(size => matchesVariantOption(product.variants, 'size', size));
    const matchesColor = selectedColors.length === 0 ||
      selectedColors.some(color => matchesVariantOption(product.variants, 'color', color));
    const matchesPrice = product.price >= priceRange[0] && product.price <= priceRange[1];
    const matchesBrand = selectedBrands.length === 0 || selectedBrands.some(brand =>
      product.name.includes(brand) || product.description.includes(brand)
    );

    const matchesSubcategory = !activeSubcategory || !activePillar || (PRODUCT_TYPE_SUBCATEGORIES.includes(activeSubcategory)
      ? (product.productType || '').trim() === activeSubcategory
      : matchesCareSubcategory(product, activeSubcategory));

    return matchesSearch && matchesCategory && matchesSubcategory && matchesUsage && matchesSize && matchesColor && matchesPrice && matchesBrand;
  });

  // 售完商品一律排在有貨商品之後，再套用顧客選擇的排序
  const sortedProducts = sortAvailableFirst([...filteredProducts].sort((a, b) => {
    switch (sortBy) {
      case '價格低到高':
        return a.price - b.price;
      case '價格高到低':
        return b.price - a.price;
      case '最新上架':
        return Number(Boolean(b.isNew)) - Number(Boolean(a.isNew));
      case '回饋數':
      case '最受歡迎':
        return (b.reviews || 0) - (a.reviews || 0);
      case '相關性':
        if (searchQuery) {
          return calculateSearchScore(b, searchQuery) - calculateSearchScore(a, searchQuery);
        }
        return 0;
      default:
        return 0;
    }
  }));

  const paginatedProducts = paginateItems(sortedProducts, currentPage, 12);

  useEffect(() => {
    setCurrentPage(1);
  }, [searchQuery, selectedCategories, activeSubcategory, selectedUsages, selectedSizes, selectedColors, selectedBrands, priceRange, sortBy]);

  // 檢查是否有任何篩選條件
  const hasActiveFilters = selectedCategories.length > 0 || selectedUsages.length > 0 ||
    selectedSizes.length > 0 || selectedColors.length > 0 ||
    selectedBrands.length > 0 || priceRange[0] > 0 || priceRange[1] < 200000;

  // 分類與全部商品用路由表的 SEO 標題（與伺服器一致），商品集合用集合名稱
  const documentTitle = collection ? formatPageTitle(collection.title) : productListingTitle({ category, tag, query: q });
  useEffect(() => {
    document.title = documentTitle;
  }, [documentTitle]);

  const getPageTitle = () => {
    if (collection) {
      return collection.title;
    }
    if (tag) {
      return `標籤: ${tag}`;
    }
    if (activePillar) {
      return activePillar.title;
    }
    if (category) {
      return category;
    }
    if (q) {
      return `搜尋: ${q}`;
    }
    return '貼近身體的每一個日常';
  };

  // 子分類橫幅與描述；照護入口的頁首文案在 src/content/carePillars.ts。
  const CATEGORY_CONFIG: Record<string, { image: string; description: string }> = {
    '女性護理': {
      image: '/images/lucissi-v5/catalog-feminine.webp',
      description: SUBCATEGORY_DESCRIPTIONS['女性護理']
    },
    '每日清潔': {
      image: '/images/lucissi-v5/catalog-cleansing.webp',
      description: SUBCATEGORY_DESCRIPTIONS['每日清潔']
    },
    '深層修護': {
      image: '/images/lucissi-v5/catalog-repair.webp',
      description: SUBCATEGORY_DESCRIPTIONS['深層修護']
    },
    '益生菌私密舒緩凝膠': {
      image: '/images/lucissi-v5/catalog-gel.webp',
      description: SUBCATEGORY_DESCRIPTIONS['益生菌私密舒緩凝膠']
    }
  };

  const DEFAULT_SEARCH_BANNER = "/images/lucissi-v5/catalog-all.webp";

  const categoryImageAlt: Record<string, string> = {
    '女性護理': '梅紫收納包中的隨身護理噴霧與濕巾',
    '每日清潔': '象牙白洗手檯邊的 Saengak 潔淨慕斯',
    '深層修護': '透明玻璃稜柱旁的修護精華噴霧',
    '益生菌私密舒緩凝膠': '淺藍凝膠包裝與單支產品的日常護理陳列',
  };

  const heroEyebrow = activePillar
    ? `${activePillar.name} · ${activePillar.eyebrow}`
    : category
      ? `LUCISSI CARE · ${category}`
      : 'LUCISSI CARE · ALL';

  const getPageImage = () => {
    if (collection?.image) return collection.image;
    if (activePillar) return activePillar.heroImage;
    if (category && CATEGORY_CONFIG[category]) {
      return CATEGORY_CONFIG[category].image;
    }
    return DEFAULT_SEARCH_BANNER;
  };

  // 獲取當前頁面描述
  const getPageDescription = () => {
    if (collection) {
      return collection.description || '精選商品系列';
    }
    if (tag) {
      return `包含 ${tag} 標籤的所有商品`;
    }
    if (activePillar) {
      return activePillar.description;
    }
    if (category && CATEGORY_CONFIG[category]) {
      return CATEGORY_CONFIG[category].description;
    }
    if (q) {
      return `"${q}" 的搜尋結果`;
    }
    return '私密保養、舒適內搭，與生理期的每一天，為妳細心挑選。';
  };

  const scrollToProductListTop = () => {
    if (productListRef.current) {
      const rect = productListRef.current.getBoundingClientRect();
      const scrollTop = window.pageYOffset || document.documentElement.scrollTop;
      const targetY = rect.top + scrollTop - 80;
      window.scrollTo({ top: Math.max(0, targetY), behavior: 'smooth' });
    } else {
      const el = document.getElementById('product-list-top');
      if (el) {
        const rect = el.getBoundingClientRect();
        const scrollTop = window.pageYOffset || document.documentElement.scrollTop;
        window.scrollTo({ top: Math.max(0, rect.top + scrollTop - 80), behavior: 'smooth' });
      }
    }
  };

  // 面向頁一律在商品後列出 LUCISSI Talk 相關文章（爬蟲備援內容列同樣的文章，見 middleware）。
  // 沒有商品的面向只顯示文章；以「套用篩選前」的面向商品數判斷，
  // 尺寸、顏色、價格等篩選把結果篩到 0 時，仍顯示一般的「找不到符合條件的商品」。
  const pillarInventoryCount = activePillar
    ? products.filter((product) => belongsToCarePillar(product, activePillar.id)).length
    : 0;
  const showPillarArticles = Boolean(activePillar) && !loading && !loadFailed;
  const showPillarPlaceholderOnly = showPillarArticles && pillarInventoryCount === 0;

  const handlePageChange = (newPage: number) => {
    setCurrentPage(newPage);
    scrollToProductListTop();
  };

  return (
    // flow-root：讓主圖的 mt-24 留在這個容器內，不要穿透到 body，否則載入時整頁會被往下推（CLS）
    <div className="flow-root min-h-screen bg-ivory" style={{ fontFamily: "Noto Sans TC, sans-serif" }}>
      <Header />

      {/* 選品主圖使用柔和底色；手機將文案移到圖片下方，保留產品全貌。 */}
      {getPageImage().startsWith('/images/lucissi-v5/') ? (
        <EditorialHero
          className="mt-24"
          compact
          preserveImage
          image={getPageImage()}
          alt={activePillar?.heroAlt || categoryImageAlt[category || ''] || '象牙白抽屜中以私密護理產品為主的完整日常選品'}
          eyebrow={heroEyebrow}
          title={getPageTitle()}
          description={getPageDescription()}
        />
      ) : (
      <div className="relative mt-24 w-full overflow-hidden">
        <div className="w-full h-[280px] sm:h-[400px] lg:h-[695px]">
          <img
            src={getPageImage()}
            alt={getPageTitle()}
            className="w-full h-full object-cover object-right"
          />
        </div>

        <div className="pointer-events-none absolute inset-0 flex items-center bg-linear-to-r/srgb from-black/55 via-black/25 to-transparent">
          <div className="w-full max-w-7xl mx-auto px-4 sm:px-6">
            <div className="max-w-full sm:max-w-[70%] lg:max-w-[60%]">
              <h1 className="text-2xl sm:text-3xl md:text-4xl lg:text-5xl font-bold text-white drop-shadow-lg mb-2 sm:mb-3">
                {getPageTitle()}
              </h1>
              <p className="text-sm sm:text-base md:text-lg text-white/90 drop-shadow-sm">
                {getPageDescription()}
              </p>
            </div>
          </div>
        </div>
      </div>
      )}

      <main className="page-content" ref={productListRef} id="product-list-top">
        <div className="max-w-7xl mx-auto px-4 sm:px-6">
          <div className="py-4 sm:py-6">
            {/* 照護面向的子分類 */}
            {activePillar && activePillar.subcategories.length > 0 && (
              <div className="mb-4 flex flex-wrap gap-2 sm:mb-6" role="group" aria-label={`${activePillar.name}子分類`}>
                {['', ...activePillar.subcategories].map((sub) => (
                  <button
                    key={sub || 'all'}
                    type="button"
                    aria-pressed={activeSubcategory === sub}
                    onClick={() => setActiveSubcategory(sub)}
                    className={`border px-4 py-1.5 text-sm transition-colors ${activeSubcategory === sub
                      ? 'border-brand bg-brand text-white'
                      : 'border-gray-200 bg-white text-gray-700 hover:border-brand hover:text-brand'}`}
                  >
                    {sub || `全部${activePillar.name}`}
                  </button>
                ))}
              </div>
            )}

            {/* Product Count and Controls - 手機版優化 */}
            <div className="flex items-center justify-between mb-4 sm:mb-6">
              {/* Product Count */}
              <div className="text-xs sm:text-sm text-gray-600">
                <span className="font-medium">{sortedProducts.length}</span> 件商品
                {loadingMethod === 'collection' && collection && (
                  <span className="hidden sm:inline ml-2 text-brand">來自 {collection.title}</span>
                )}
                {loadingMethod === 'tag' && tag && (
                  <span className="hidden sm:inline ml-2 text-brand">標籤: {tag}</span>
                )}
              </div>

              {/* Sort and Filter Controls - 手機版優化 */}
              <div className="flex items-center gap-2 sm:gap-3">
                {/* Sort By - 手機版簡化 */}
                <div className="relative">
                  <button
                    className="flex items-center gap-2 px-3 sm:px-4 py-2 bg-white border border-gray-200 hover:border-brand transition-colors cursor-pointer rounded-lg"
                    onClick={() => {
                      setIsSortOpen(!isSortOpen);
                      setIsFilterOpen(false);
                    }}
                  >
                    <i className="ri-arrow-up-down-line text-gray-600 text-base sm:text-lg"></i>
                    <span className="hidden sm:inline text-sm text-gray-700">{sortBy}</span>
                  </button>

                  {isSortOpen && (
                    <>
                      <div
                        className="fixed inset-0 z-30"
                        onClick={() => setIsSortOpen(false)}
                      ></div>
                      <div className="absolute top-full right-0 mt-2 w-48 sm:w-56 bg-white border border-gray-200 shadow-xl z-40 rounded-lg overflow-hidden">
                        <div className="py-2">
                          {sortOptions.map((option) => (
                            <button
                              key={option}
                              onClick={() => {
                                setSortBy(option);
                                setIsSortOpen(false);
                              }}
                              className={`w-full px-4 py-2.5 text-left text-sm hover:bg-blush transition-colors ${sortBy === option ? 'bg-blush font-medium text-brand' : 'font-normal text-gray-700'
                                }`}
                            >
                              {option}
                            </button>
                          ))}
                        </div>
                      </div>
                    </>
                  )}
                </div>

                {/* Filter - 手機版優化 */}
                <div className="relative">
                  <button
                    className="flex items-center justify-center gap-2 px-3 sm:px-4 py-2 bg-brand text-white hover:bg-brand transition-colors cursor-pointer rounded-lg"
                    onClick={() => {
                      setIsFilterOpen(!isFilterOpen);
                      setIsSortOpen(false);
                    }}
                  >
                    <i className="ri-equalizer-line text-base sm:text-lg"></i>
                    <span className="text-sm font-medium">篩選</span>
                    {hasActiveFilters && (
                      <span className="w-2 h-2 bg-white rounded-full"></span>
                    )}
                  </button>
                </div>
              </div>
            </div>
          </div>

          {/* === Filter Sidebar - 手機版全屏優化 === */}
          <AnimatePresence>
            {isFilterOpen && (
              <>
                {/* Backdrop */}
                <motion.div
                  className="fixed inset-0 bg-black bg-opacity-50 z-40"
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                  exit={{ opacity: 0 }}
                  onClick={() => setIsFilterOpen(false)}
                />
                {/* Panel - 手機版全屏 */}
                <motion.aside
                  className="fixed top-0 right-0 h-full w-full sm:w-96 bg-white shadow-xl z-50 overflow-y-auto"
                  initial={{ x: '100%' }}
                  animate={{ x: 0 }}
                  exit={{ x: '100%' }}
                  transition={{ type: "tween", duration: 0.3 }}
                >
                  <div className="flex flex-col h-full">
                    {/* Header - 固定在頂部 */}
                    <div className="sticky top-0 bg-white border-b border-gray-200 z-10">
                      <div className="flex items-center justify-between p-4 sm:p-6">
                        <h3 className="text-lg font-semibold text-gray-900">篩選條件</h3>
                        <button
                          onClick={() => setIsFilterOpen(false)}
                          className="w-9 h-9 flex items-center justify-center hover:bg-gray-100 transition-colors cursor-pointer rounded-lg"
                        >
                          <i className="ri-close-line text-xl text-gray-600"></i>
                        </button>
                      </div>

                      {/* Applied Filters Tags - 手機版優化 */}
                      {hasActiveFilters && (
                        <div className="px-4 sm:px-6 pb-4">
                          <div className="flex flex-wrap items-center gap-2">
                            {selectedCategories.map((category) => (
                              <span key={category} className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-blush text-brand text-xs sm:text-sm rounded-full">
                                {category}
                                <button
                                  onClick={() => handleCategoryToggle(category)}
                                  className="hover:text-brand cursor-pointer"
                                >
                                  <i className="ri-close-line text-sm"></i>
                                </button>
                              </span>
                            ))}

                            {selectedUsages.map((usage) => (
                              <span key={usage} className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-blush text-brand text-xs sm:text-sm rounded-full">
                                {usage}
                                <button
                                  onClick={() => handleUsageToggle(usage)}
                                  className="hover:text-brand cursor-pointer"
                                >
                                  <i className="ri-close-line text-sm"></i>
                                </button>
                              </span>
                            ))}

                            {selectedSizes.map((size) => (
                              <span key={size} className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-blush text-brand text-xs sm:text-sm rounded-full">
                                {size}
                                <button
                                  onClick={() => handleSizeToggle(size)}
                                  className="hover:text-brand cursor-pointer"
                                >
                                  <i className="ri-close-line text-sm"></i>
                                </button>
                              </span>
                            ))}

                            {selectedColors.map((color) => (
                              <span key={color} className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-blush text-brand text-xs sm:text-sm rounded-full">
                                {color}
                                <button
                                  onClick={() => handleColorToggle(color)}
                                  className="hover:text-brand cursor-pointer"
                                >
                                  <i className="ri-close-line text-sm"></i>
                                </button>
                              </span>
                            ))}

                            {selectedBrands.map((brand) => (
                              <span key={brand} className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-blush text-brand text-xs sm:text-sm rounded-full">
                                {brand}
                                <button
                                  onClick={() => handleBrandToggle(brand)}
                                  className="hover:text-brand cursor-pointer"
                                >
                                  <i className="ri-close-line text-sm"></i>
                                </button>
                              </span>
                            ))}

                            {(priceRange[0] > 0 || priceRange[1] < 200000) && (
                              <span className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-blush text-brand text-xs sm:text-sm rounded-full">
                                ${priceRange[0].toLocaleString()} - ${priceRange[1].toLocaleString()}
                                <button
                                  onClick={() => setPriceRange([0, 200000])}
                                  className="hover:text-brand cursor-pointer"
                                >
                                  <i className="ri-close-line text-sm"></i>
                                </button>
                              </span>
                            )}
                          </div>
                        </div>
                      )}
                    </div>

                    {/* Filter Content - 可滾動區域 */}
                    <div className="flex-1 overflow-y-auto p-4 sm:p-6">
                      {/* Category Filter */}
                      <div className="mb-6">
                        <button
                          onClick={() => toggleSection('category')}
                          className="w-full flex items-center justify-between py-3 text-left border-b border-gray-200"
                        >
                          <span className="text-sm font-semibold text-gray-900">類別</span>
                          <i className={`ri-${expandedSections.category ? 'subtract' : 'add'}-line text-gray-500 text-lg transition-transform duration-200`}></i>
                        </button>
                        <div className={`overflow-hidden transition-all duration-300 ease-in-out ${expandedSections.category ? 'max-h-96 opacity-100' : 'max-h-0 opacity-0'}`}>
                          <div className="pt-4 space-y-3">
                            {categories.map((category) => (
                              <label key={category} className="flex items-center cursor-pointer group">
                                <div className="relative">
                                  <input
                                    type="checkbox"
                                    checked={selectedCategories.includes(category)}
                                    onChange={() => handleCategoryToggle(category)}
                                    className="sr-only"
                                  />
                                  <div className={`w-5 h-5 border-2 rounded transition-all duration-200 ${selectedCategories.includes(category)
                                    ? 'border-brand bg-brand'
                                    : 'border-gray-300 bg-white group-hover:border-mauve'
                                    }`}>
                                    {selectedCategories.includes(category) && (
                                      <div className="w-full h-full flex items-center justify-center">
                                        <i className="ri-check-line text-white text-xs"></i>
                                      </div>
                                    )}
                                  </div>
                                </div>
                                <span className={`ml-3 text-sm transition-colors duration-200 ${selectedCategories.includes(category) ? 'text-gray-900 font-medium' : 'text-gray-700'
                                  }`}>
                                  {category}
                                </span>
                              </label>
                            ))}
                          </div>
                        </div>
                      </div>

                      {/* Usage Filter */}
                      <div className="mb-6">
                        <button
                          onClick={() => toggleSection('usage')}
                          className="w-full flex items-center justify-between py-3 text-left border-b border-gray-200"
                        >
                          <span className="text-sm font-semibold text-gray-900">用途</span>
                          <i className={`ri-${expandedSections.usage ? 'subtract' : 'add'}-line text-gray-500 text-lg transition-transform duration-200`}></i>
                        </button>
                        <div className={`overflow-hidden transition-all duration-300 ease-in-out ${expandedSections.usage ? 'max-h-96 opacity-100' : 'max-h-0 opacity-0'}`}>
                          <div className="pt-4 space-y-3">
                            {usageOptions.map((usage) => (
                              <label key={usage} className="flex items-center cursor-pointer group">
                                <div className="relative">
                                  <input
                                    type="checkbox"
                                    checked={selectedUsages.includes(usage)}
                                    onChange={() => handleUsageToggle(usage)}
                                    className="sr-only"
                                  />
                                  <div className={`w-5 h-5 border-2 rounded transition-all duration-200 ${selectedUsages.includes(usage)
                                    ? 'border-brand bg-brand'
                                    : 'border-gray-300 bg-white group-hover:border-mauve'
                                    }`}>
                                    {selectedUsages.includes(usage) && (
                                      <div className="w-full h-full flex items-center justify-center">
                                        <i className="ri-check-line text-white text-xs"></i>
                                      </div>
                                    )}
                                  </div>
                                </div>
                                <span className={`ml-3 text-sm transition-colors duration-200 ${selectedUsages.includes(usage) ? 'text-gray-900 font-medium' : 'text-gray-700'
                                  }`}>
                                  {usage}
                                </span>
                              </label>
                            ))}
                          </div>
                        </div>
                      </div>

                      {/* Size Filter */}
                      <div className="mb-6">
                        <button
                          onClick={() => toggleSection('size')}
                          className="w-full flex items-center justify-between py-3 text-left border-b border-gray-200"
                        >
                          <span className="text-sm font-semibold text-gray-900">尺寸</span>
                          <i className={`ri-${expandedSections.size ? 'subtract' : 'add'}-line text-gray-500 text-lg transition-transform duration-200`}></i>
                        </button>
                        <div className={`overflow-hidden transition-all duration-300 ease-in-out ${expandedSections.size ? 'max-h-96 opacity-100' : 'max-h-0 opacity-0'}`}>
                          <div className="pt-4 grid grid-cols-3 gap-2">
                            {sizeOptions.map((size) => (
                              <button
                                key={size}
                                onClick={() => handleSizeToggle(size)}
                                className={`py-2.5 text-sm font-medium border-2 rounded-lg transition-all duration-200 ${selectedSizes.includes(size)
                                  ? 'border-brand bg-blush text-brand'
                                  : 'border-gray-200 bg-white text-gray-700 hover:border-mauve'
                                  }`}
                              >
                                {size}
                              </button>
                            ))}
                          </div>
                        </div>
                      </div>

                      {/* Color Filter */}
                      <div className="mb-6">
                        <button
                          onClick={() => toggleSection('color')}
                          className="w-full flex items-center justify-between py-3 text-left border-b border-gray-200"
                        >
                          <span className="text-sm font-semibold text-gray-900">顏色</span>
                          <i className={`ri-${expandedSections.color ? 'subtract' : 'add'}-line text-gray-500 text-lg transition-transform duration-200`}></i>
                        </button>
                        <div className={`overflow-hidden transition-all duration-300 ease-in-out ${expandedSections.color ? 'max-h-96 opacity-100' : 'max-h-0 opacity-0'}`}>
                          <div className="pt-4 space-y-3">
                            {colorOptions.map((color) => (
                              <label key={color} className="flex items-center cursor-pointer group">
                                <div className="relative">
                                  <input
                                    type="checkbox"
                                    checked={selectedColors.includes(color)}
                                    onChange={() => handleColorToggle(color)}
                                    className="sr-only"
                                  />
                                  <div className={`w-5 h-5 border-2 rounded transition-all duration-200 ${selectedColors.includes(color)
                                    ? 'border-brand bg-brand'
                                    : 'border-gray-300 bg-white group-hover:border-mauve'
                                    }`}>
                                    {selectedColors.includes(color) && (
                                      <div className="w-full h-full flex items-center justify-center">
                                        <i className="ri-check-line text-white text-xs"></i>
                                      </div>
                                    )}
                                  </div>
                                </div>
                                <span className={`ml-3 text-sm transition-colors duration-200 ${selectedColors.includes(color) ? 'text-gray-900 font-medium' : 'text-gray-700'
                                  }`}>
                                  {color}
                                </span>
                              </label>
                            ))}
                          </div>
                        </div>
                      </div>
                    </div>

                    {/* Footer Buttons - 固定在底部 */}
                    <div className="sticky bottom-0 bg-white border-t border-gray-200 p-4 sm:p-6 space-y-3">
                      <button
                        onClick={() => setIsFilterOpen(false)}
                        className="w-full py-3.5 bg-brand text-white font-medium hover:bg-brand transition-colors cursor-pointer whitespace-nowrap rounded-lg"
                      >
                        查看 {sortedProducts.length} 項結果
                      </button>
                      <button
                        onClick={() => {
                          clearAllFilters();
                        }}
                        className="w-full py-2.5 text-sm text-gray-600 hover:text-gray-800 transition-colors cursor-pointer whitespace-nowrap"
                      >
                        清除所有篩選
                      </button>
                    </div>
                  </div>
                </motion.aside>
              </>
            )}
          </AnimatePresence>

          {/* 載入中先佔滿一個畫面高，避免頁尾先出現、商品載入後又被往下推（CLS） */}
          {loading && (
            <div className="text-center py-16 min-h-screen">
              <div className="inline-block animate-spin h-8 w-8 border-b-2 border-brand rounded-full"></div>
              <p className="mt-4 text-sm sm:text-base text-gray-600">載入商品中...</p>
            </div>
          )}

          {/* 產品 Grid - 手機版優化 */}
          {!loading && sortedProducts.length > 0 && (
            <motion.div
              className="pb-8 sm:pb-12"
              initial="hidden"
              animate="show"
              variants={{
                hidden: { opacity: 1 },
                show: { opacity: 1, transition: { staggerChildren: 0.05 } },
              }}
            >
              <div
                className="grid grid-cols-2 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-3 sm:gap-4 lg:gap-6"
                data-product-shop
              >
                {paginatedProducts.items.map((product, index) => (
                  <motion.div
                    key={product.id}
                    variants={{
                      hidden: { opacity: 0, y: 16 },
                      show: { opacity: 1, y: 0, transition: { duration: 0.2 } },
                    }}
                  >
                    {/* 桌機一排 4 張；前 4 張是首屏圖片 */}
                    <ProductCard product={product} priority={index < 4} />
                  </motion.div>
                ))}
              </div>
            </motion.div>
          )}

          {!loading && sortedProducts.length === 0 && !showPillarPlaceholderOnly && (
            <div className="text-center py-12 sm:py-16">
              <i className="ri-search-line text-3xl sm:text-4xl text-gray-400 mb-3 sm:mb-4"></i>
              <h3 className="text-lg sm:text-xl font-semibold text-gray-900 mb-2">
                {loadFailed ? '目前無法載入商品' : '找不到符合條件的商品'}
              </h3>
              <p className="text-sm sm:text-base text-gray-600">
                {loadFailed ? '請稍後重新整理頁面再試一次' : '請嘗試調整搜尋條件或篩選設定'}
              </p>
            </div>
          )}

          {/* Pagination */}
          {!loading && paginatedProducts.pageCount > 1 && (
            <div className="flex justify-center items-center gap-2 py-6 sm:py-8">
              <button
                type="button"
                aria-label="上一頁"
                disabled={paginatedProducts.page === 1}
                onClick={() => handlePageChange(Math.max(1, paginatedProducts.page - 1))}
                className="p-2 text-gray-500 hover:text-gray-700 transition-colors cursor-pointer rounded-lg hover:bg-gray-100 disabled:cursor-not-allowed disabled:opacity-30"
              >
                <i className="ri-arrow-left-s-line text-lg"></i>
              </button>
              {Array.from({ length: paginatedProducts.pageCount }, (_, index) => index + 1).map((page) => (
                <button
                  type="button"
                  key={page}
                  aria-current={page === paginatedProducts.page ? 'page' : undefined}
                  onClick={() => handlePageChange(page)}
                  className={`px-3 py-1.5 sm:px-4 sm:py-2 font-medium cursor-pointer rounded-lg text-sm ${page === paginatedProducts.page
                    ? 'bg-brand text-white'
                    : 'text-gray-600 hover:bg-gray-100'}`}
                >
                  {page}
                </button>
              ))}
              <button
                type="button"
                aria-label="下一頁"
                disabled={paginatedProducts.page === paginatedProducts.pageCount}
                onClick={() => handlePageChange(Math.min(paginatedProducts.pageCount, paginatedProducts.page + 1))}
                className="p-2 text-gray-500 hover:text-gray-700 transition-colors cursor-pointer rounded-lg hover:bg-gray-100 disabled:cursor-not-allowed disabled:opacity-30"
              >
                <i className="ri-arrow-right-s-line text-lg"></i>
              </button>
            </div>
          )}
          {showPillarArticles && activePillar && (
            <PillarArticles pillar={activePillar} hasProducts={pillarInventoryCount > 0} />
          )}
        </div>
      </main>

      <Footer />
    </div>
  );
}
