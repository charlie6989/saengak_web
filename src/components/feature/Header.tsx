import BrandLogo from '../base/BrandLogo';
import { CARE_PILLARS, ENDORSEMENT, resolveCategoryName } from '../../content/carePillars';
import { DEFAULT_FREE_SHIPPING_THRESHOLD, DEFAULT_PICKUP_FREE_SHIPPING_THRESHOLD } from '../../domain/shipping';
import { formatTwd } from '../../domain/shippingMethods';
import { useState, useEffect, useRef } from 'react';
import { useLocation, useNavigate, Link } from 'react-router-dom';
import { useCart } from '../../contexts/CartContext';
import { mockUsers, mockAuthState } from '../../mocks/userData';
import AuthModal from './AuthModal';
import SearchOverlay from './SearchOverlay';
import { supabase } from '../../lib/supabase';

interface HeaderProps {
  /** 商品頁在手機版改用固定購買列，隱藏底部懸浮導覽避免遮住價格與購買按鈕 */
  hideMobileBottomNav?: boolean;
}

export default function Header({ hideMobileBottomNav = false }: HeaderProps = {}) {
  const [isSearchOverlayOpen, setIsSearchOverlayOpen] = useState(false);
  const [isAuthModalOpen, setIsAuthModalOpen] = useState(false);
  const [isUserMenuOpen, setIsUserMenuOpen] = useState(false);
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);
  const [authMode, setAuthMode] = useState<'login' | 'register'>('login');
  const [user, setUser] = useState<any>(null);
  const [useMockData, setUseMockData] = useState(false);
  const userMenuRef = useRef<HTMLDivElement>(null);
  const { getTotalItems, setIsCartOpen } = useCart();
  const location = useLocation();
  const navigate = useNavigate();

  const userDisplayName = (user?.name || user?.user_metadata?.name || user?.user_metadata?.full_name || '').trim();
  const hasDistinctName = Boolean(userDisplayName && userDisplayName !== user?.email);

  // 檢查用戶登入狀態
  useEffect(() => {
    const getUser = async () => {
      // 檢查是否使用假數據模式
      const mockMode = import.meta.env.DEV && localStorage.getItem('useMockAuth') === 'true';
      setUseMockData(mockMode);

      if (mockMode) {
        // 使用假數據
        const mockUser = localStorage.getItem('mockCurrentUser');
        if (mockUser) {
          const userData = JSON.parse(mockUser);
          setUser(userData);
          mockAuthState.isLoggedIn = true;
          mockAuthState.currentUser = userData;
        }
      } else {
        // 使用真實 Supabase - 添加錯誤處理
        try {
          const { data, error } = await supabase.auth.getUser();
          if (error) {
            // 如果是會話錯誤，不要拋出錯誤，只是設置用戶為 null
            if (error.message.includes('Auth session missing') || error.message.includes('session')) {
              setUser(null);
            } else {
              console.error('Supabase getUser error:', error);
              setUser(null);
            }
          } else {
            setUser(data.user);
          }
        } catch (err) {
          console.error('Unexpected error while fetching user:', err);
          setUser(null);
        }
      }
    };

    getUser();

    // 若為真實模式則監聽認證狀態變化
    if (!useMockData) {
      const { data: { subscription } } = supabase.auth.onAuthStateChange(
        (_event, session) => {
          setUser(session?.user || null);
        }
      );
      return () => subscription?.unsubscribe();
    }
  }, [useMockData]);

  // 點擊外部與換頁自動關閉用戶選單
  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (userMenuRef.current && !userMenuRef.current.contains(event.target as Node)) {
        setIsUserMenuOpen(false);
      }
    };

    if (isUserMenuOpen) {
      document.addEventListener('mousedown', handleClickOutside);
    }
    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
    };
  }, [isUserMenuOpen]);

  useEffect(() => {
    setIsUserMenuOpen(false);
    setIsMobileMenuOpen(false);
  }, [location.pathname, location.search]);

  // 關閉手機選單
  useEffect(() => {
    if (isMobileMenuOpen) {
      document.body.style.overflow = 'hidden';
    } else {
      document.body.style.overflow = 'unset';
    }
    return () => {
      document.body.style.overflow = 'unset';
    };
  }, [isMobileMenuOpen]);

  const handleAuthClick = (mode: 'login' | 'register') => {
    setAuthMode(mode);
    setIsAuthModalOpen(true);
  };

  const handleUserIconClick = () => {
    if (user) {
      setIsUserMenuOpen(!isUserMenuOpen);
    } else {
      navigate('/login');
    }
  };

  const handleLogout = async () => {
    if (useMockData) {
      // 假數據登出
      localStorage.removeItem('mockCurrentUser');
      setUser(null);
      mockAuthState.isLoggedIn = false;
      mockAuthState.currentUser = null;
    } else {
      // 真實登出
      try {
        await supabase.auth.signOut();
      } catch (err) {
        console.error('Error during sign out:', err);
      }
    }
    setIsUserMenuOpen(false);
    navigate('/');
  };

  const handleCartClick = () => {
    setIsCartOpen(true);
  };

  const handleSearchIconClick = () => {
    setIsSearchOverlayOpen(true);
  };

  const handleLogoClick = () => {
    navigate('/');
  };

  // 切換假數據模式（開發用）
  const toggleMockMode = () => {
    const newMode = !useMockData;
    localStorage.setItem('useMockAuth', newMode.toString());
    if (!newMode) {
      localStorage.removeItem('mockCurrentUser');
      setUser(null);
    }
    window.location.reload();
  };

  // 照護入口；舊分類網址（私密護理、貼身穿著、身體保養、輕盈運動…）也會標示對應入口為目前頁面
  const productCategories = CARE_PILLARS.map((pillar) => ({ name: pillar.name, href: `/products?category=${pillar.name}` }));
  const activeCategory = location.pathname === '/products'
    ? resolveCategoryName(new URLSearchParams(location.search).get('category') || '')
    : '';
  const desktopNavClass = (active: boolean) =>
    `font-semibold transition-colors duration-200 whitespace-nowrap hover:text-brand outline-hidden focus:outline-hidden ${active ? 'text-brand border-b border-brand' : 'text-[#2A2725]'}`;
  // 公告列不另打 API，直接用程式預設門檻（比照 lucissi.com：超商取貨滿 NT$699、宅配滿 NT$1,500 免運）。
  // 超商取貨關閉或 site_settings 門檻改變時，這裡要一起改。手機寬度只放得下超商那一句。
  const pickupFree = `超商取貨滿 ${formatTwd(DEFAULT_PICKUP_FREE_SHIPPING_THRESHOLD)}`;
  const homeFree = `宅配滿 ${formatTwd(DEFAULT_FREE_SHIPPING_THRESHOLD)}`;

  return (
    <>
      {/* 頂部橫幅 - 固定在最頂部，固定高度 */}
      <div
        className="fixed top-0 left-0 w-full bg-brand text-white text-center overflow-hidden z-50"
        style={{ height: 'var(--marquee-height)', fontFamily: "Noto Sans TC, sans-serif" }}
      >
        <p className="flex h-full items-center justify-center whitespace-nowrap px-4 text-xs text-white sm:text-sm">
          <span className="sm:hidden">{ENDORSEMENT}｜{pickupFree} 免運</span>
          <span className="hidden sm:inline">{ENDORSEMENT}｜{pickupFree}、{homeFree} 免運</span>
        </p>
      </div>

      {/* 桌面版 - 滿版導覽列選單，去除左右空隙 */}
      <header
        className="hidden lg:block fixed top-0 left-0 w-full z-50 bg-blush"
        style={{ marginTop: 'var(--marquee-height)', height: '64px' }}
      >
        <div
          className="w-full px-6 lg:px-12"
          style={{
            backgroundColor: '#ECE8E2'
          }}
        >
          {/* 主導航 - 滿版設計，無左右空隙 */}
          <div
            className="w-full"
            style={{
              height: '64px',
              backgroundColor: '#ECE8E2',
              borderRadius: '0px'
            }}
          >
            <div className="flex items-center justify-between h-full">
              {/* 左側 - 手機版漢堡選單按鈕 */}
              <button
                onClick={() => setIsMobileMenuOpen(!isMobileMenuOpen)}
                aria-label={isMobileMenuOpen ? '關閉主選單' : '開啟主選單'}
                className="lg:hidden flex items-center justify-center cursor-pointer transition-colors duration-200 hover:text-brand outline-hidden focus:outline-hidden border-none bg-transparent"
                style={{
                  width: '48px',
                  height: '48px',
                  border: 'none',
                  background: 'transparent'
                }}
              >
                <i
                  className={isMobileMenuOpen ? "ri-close-line" : "ri-menu-line"}
                  style={{
                    fontSize: '32px',
                    color: '#2A2725'
                  }}
                ></i>
              </button>

              {/* 中央 - Logo圖片 - 手機版置中 */}
              <div className="flex items-center lg:mr-auto">
                <Link to="/" className="flex items-center cursor-pointer outline-hidden focus:outline-hidden">
                  <BrandLogo className="w-[150px]" />
                </Link>
              </div>

              {/* 中央 - 完整導航選單 - 桌面版 */}
              <nav
                className="hidden lg:flex items-center justify-center flex-1"
                style={{ gap: 'min(24px, 1.8vw)' }} // 七個項目，間距略收
              >
                <Link
                  to="/products"
                  className={desktopNavClass(location.pathname === '/products' && !activeCategory)}
                  style={{ fontSize: 'min(16px, 1.11vw)' }}
                >
                  全部商品
                </Link>

                {productCategories.map((category) => (
                  <Link
                    key={category.name}
                    to={category.href}
                    aria-current={activeCategory === category.name ? 'page' : undefined}
                    className={desktopNavClass(activeCategory === category.name)}
                    style={{ fontSize: 'min(16px, 1.11vw)' }}
                  >
                    {category.name}
                  </Link>
                ))}

                <Link
                  to="/community"
                  className={desktopNavClass(location.pathname.startsWith('/community') || location.pathname.startsWith('/blog'))}
                  style={{ fontSize: 'min(16px, 1.11vw)' }}
                >
                  LUCISSI Talk
                </Link>
              </nav>

              {/* 右側 - 功能圖標 - 手機版優化 */}
              <div
                className="flex items-center ml-auto"
                style={{ gap: 'min(16px, 1.39vw)' }} // 手機版減少間距
              >
                {/* 搜尋按鈕 - 手機版也顯示 */}
                <button
                  onClick={handleSearchIconClick}
                  aria-label="開啟商品搜尋"
                  className="flex items-center justify-center cursor-pointer transition-colors duration-200 hover:text-brand outline-hidden focus:outline-hidden border-none bg-transparent"
                  style={{
                    width: '44px',
                    height: '44px',
                    border: 'none',
                    background: 'transparent'
                  }}
                >
                  <i
                    className="ri-search-line"
                    style={{
                      fontSize: '28px',
                      color: '#2A2725'
                    }}
                  ></i>
                </button>

                {/* 用戶選單 - 桌面版 */}
                <div className="hidden lg:block relative" ref={userMenuRef}>
                  <button
                    onClick={handleUserIconClick}
                    aria-label={user ? '開啟會員選單' : '前往會員登入'}
                    className="flex items-center justify-center cursor-pointer transition-colors duration-200 hover:text-brand outline-hidden focus:outline-hidden border-none bg-transparent"
                    style={{
                      width: 'min(24px, 1.67vw)',
                      height: 'min(24px, 1.67vw)',
                      border: 'none',
                      background: 'transparent'
                    }}
                  >
                    <i
                      className="ri-user-line"
                      style={{
                        fontSize: 'min(24px, 1.67vw)',
                        color: '#2A2725'
                      }}
                    ></i>
                  </button>

                  {/* 用戶下拉選單 */}
                  {isUserMenuOpen && user && (
                    <div className="absolute right-0 mt-2 w-60 sm:w-64 bg-white rounded-lg shadow-xl py-1.5 z-50 border border-gray-200">
                      {/* ph-no-capture：會員姓名與 Email 不進入 PostHog 畫面錄影（src/lib/posthog.ts） */}
                      <div className="px-4 py-2.5 border-b border-gray-100 ph-no-capture">
                        <div
                          className="font-medium text-sm text-gray-900 truncate"
                          title={hasDistinctName ? userDisplayName : (user.email || '會員')}
                        >
                          {hasDistinctName ? userDisplayName : (user.email || '會員')}
                        </div>
                        {hasDistinctName ? (
                          <div
                            className="text-gray-500 text-xs truncate mt-0.5"
                            title={user.email}
                          >
                            {user.email}
                          </div>
                        ) : (
                          <div className="text-gray-500 text-xs mt-0.5">
                            一般會員
                          </div>
                        )}
                      </div>
                      <button
                        onClick={() => {
                          setIsUserMenuOpen(false);
                          navigate('/profile');
                        }}
                        className="block w-full text-left px-4 py-2 text-sm text-gray-700 hover:bg-gray-50 hover:text-brand transition-colors cursor-pointer"
                      >
                        <i className="ri-user-line mr-2 text-brand"></i>
                        會員中心
                      </button>
                      <button
                        onClick={() => {
                          setIsUserMenuOpen(false);
                          navigate('/profile?tab=orders');
                        }}
                        className="block w-full text-left px-4 py-2 text-sm text-gray-700 hover:bg-gray-50 hover:text-brand transition-colors cursor-pointer"
                      >
                        <i className="ri-shopping-bag-line mr-2 text-brand"></i>
                        訂單查詢
                      </button>
                      <button
                        onClick={() => {
                          setIsUserMenuOpen(false);
                          navigate('/profile?tab=favorites');
                        }}
                        className="block w-full text-left px-4 py-2 text-sm text-gray-700 hover:bg-gray-50 hover:text-brand transition-colors cursor-pointer"
                      >
                        <i className="ri-heart-line mr-2 text-brand"></i>
                        我的收藏
                      </button>
                      <div className="border-t border-gray-100 mt-1">
                        <button
                          onClick={handleLogout}
                          className="block w-full text-left px-4 py-2 text-sm text-red-600 hover:bg-red-50 transition-colors cursor-pointer"
                        >
                          <i className="ri-logout-box-line mr-2 text-red-500"></i>
                          登出
                        </button>
                      </div>
                    </div>
                  )}
                </div>

                {/* 購物車按鈕 - 手機版優化 */}
                <button
                  onClick={handleCartClick}
                  aria-label="開啟購物車"
                  data-testid="desktop-cart-button"
                  className="flex items-center justify-center cursor-pointer relative transition-colors duration-200 hover:text-brand outline-hidden focus:outline-hidden border-none bg-transparent"
                  style={{
                    width: '44px',
                    height: '44px',
                    border: 'none',
                    background: 'transparent'
                  }}
                >
                  <i
                    className="ri-shopping-bag-line"
                    style={{
                      fontSize: '28px',
                      color: '#2A2725'
                    }}
                  ></i>
                  <span
                    className="absolute -top-1 -right-1 text-white flex items-center justify-center text-center leading-none"
                    style={{
                      backgroundColor: '#EF4444',
                      borderRadius: '50%',
                      width: '20px',
                      height: '20px',
                      fontSize: '12px',
                      fontWeight: '600'
                    }}
                  >
                    {getTotalItems()}
                  </span>
                </button>
              </div>
            </div>
          </div>
        </div>
      </header>

      {/* 手機版 - 頂部簡化 Logo 欄 */}
      <header
        className="lg:hidden fixed top-0 left-0 w-full z-50 bg-blush"
        style={{ marginTop: 'var(--marquee-height)', height: '64px' }}
      >
        <div className="flex items-center justify-center h-16 px-4">
          <Link to="/" className="flex items-center cursor-pointer">
            <BrandLogo className="w-[138px]" />
          </Link>
        </div>
      </header>

      {/* 手機版 - 底部膠囊式懸浮導航；底下加漸層底色，按鈕之間不會露出頁面文字 */}
      {!hideMobileBottomNav && (
      <div className="lg:hidden fixed bottom-0 left-0 right-0 z-50 pt-8 pb-6 px-4 pointer-events-none bg-linear-to-t from-[#F7F6F3] from-55% via-[#F7F6F3]/80 to-transparent">
        <div className="flex items-center justify-between gap-3 pointer-events-auto">
          {/* 左側膠囊 - 選單按鈕 */}
          <button
            onClick={() => setIsMobileMenuOpen(!isMobileMenuOpen)}
            aria-label={isMobileMenuOpen ? '關閉主選單' : '開啟主選單'}
            className="flex items-center gap-2 px-5 py-3 bg-white rounded-full shadow-lg hover:shadow-xl transition-all duration-200 cursor-pointer border-none outline-hidden focus:outline-hidden"
            style={{
              fontFamily: "Noto Sans TC, sans-serif"
            }}
          >
            <i
              className={isMobileMenuOpen ? "ri-close-line" : "ri-menu-line"}
              style={{
                fontSize: '24px',
                color: '#2A2725'
              }}
            ></i>
            <span className="text-sm font-semibold text-gray-900">選單</span>
          </button>

          {/* 中間膠囊 - 搜尋按鈕 */}
          <button
            onClick={handleSearchIconClick}
            aria-label="開啟商品搜尋"
            className="flex items-center justify-center w-14 h-14 bg-brand rounded-full shadow-lg hover:shadow-xl hover:bg-brand transition-all duration-200 cursor-pointer border-none outline-hidden focus:outline-hidden"
          >
            <i
              className="ri-search-line"
              style={{
                fontSize: '24px',
                color: '#FFFFFF'
              }}
            ></i>
          </button>

          {/* 右側膠囊 - 購物車按鈕 */}
          <button
            onClick={handleCartClick}
            aria-label="開啟購物車"
            data-testid="mobile-cart-button"
            className="flex items-center gap-2 px-5 py-3 bg-white rounded-full shadow-lg hover:shadow-xl transition-all duration-200 cursor-pointer relative border-none outline-hidden focus:outline-hidden"
            style={{
              fontFamily: "Noto Sans TC, sans-serif"
            }}
          >
            <i
              className="ri-shopping-bag-line"
              style={{
                fontSize: '24px',
                color: '#2A2725'
              }}
            ></i>
            <span className="text-sm font-semibold text-gray-900">購物車</span>
            {getTotalItems() > 0 && (
              <span
                className="absolute -top-1 -right-1 text-white flex items-center justify-center"
                style={{
                  backgroundColor: '#EF4444',
                  borderRadius: '50%',
                  width: '22px',
                  height: '22px',
                  fontSize: '12px',
                  fontWeight: '600'
                }}
              >
                {getTotalItems()}
              </span>
            )}
          </button>
        </div>
      </div>
      )}

      {/* 手機版全屏選單 */}
      {isMobileMenuOpen && (
        <div className="fixed inset-0 z-40 lg:hidden" style={{ marginTop: '96px' }}>
          {/* 背景遮罩 */}
          <div 
            className="absolute inset-0 bg-black/50 backdrop-blur-xs"
            onClick={() => setIsMobileMenuOpen(false)}
          ></div>
          
          {/* 選單內容 - 從底部滑入 */}
          <div 
            className="absolute inset-x-0 bottom-0 bg-white shadow-2xl overflow-y-auto rounded-t-3xl"
            style={{ 
              maxHeight: 'calc(100vh - 96px - 100px)',
              animation: 'slideUp 0.3s ease-out'
            }}
          >
            {/* 底部留白：選單貼齊畫面底部，最後幾列會被底部浮動按鈕列（約 104px）蓋住，要能捲到按鈕上方 */}
            <nav className="pt-6 pb-[calc(8rem+env(safe-area-inset-bottom))]">
              {/* 未登入：登入入口放在最上方，打開選單就看得到 */}
              {!user && (
                <Link
                  to="/login"
                  onClick={() => setIsMobileMenuOpen(false)}
                  className="block w-full text-left px-6 py-4 text-lg font-semibold text-gray-800 hover:bg-gray-50 transition-colors duration-200 border-b border-gray-100 flex items-center"
                >
                  <i className="ri-user-line mr-3 text-xl text-brand"></i>
                  登入 / 註冊
                </Link>
              )}

              {/* 全部商品 */}
              <Link
                to="/products"
                onClick={() => setIsMobileMenuOpen(false)}
                className="block w-full text-left px-6 py-4 text-lg font-semibold text-gray-800 hover:bg-gray-50 transition-colors duration-200 border-b border-gray-100"
              >
                <i className="ri-store-line mr-3 text-xl text-brand"></i>
                全部商品
              </Link>

              {/* 產品分類 */}
              <div className="border-b border-gray-200 pb-2">
                <div className="px-6 py-3 text-xs font-semibold text-gray-500 uppercase tracking-wide">照護面向</div>
                {productCategories.map((category, index) => (
                  <Link
                    key={index}
                    to={category.href}
                    onClick={() => setIsMobileMenuOpen(false)}
                    className="block w-full text-left px-6 py-3 text-base text-gray-700 hover:bg-gray-50 transition-colors duration-200"
                  >
                    {category.name}
                  </Link>
                ))}
              </div>

              {/* 其他選單項目 */}
              <div className="border-b border-gray-200 pb-2">
                <Link
                  to="/promotion"
                  onClick={() => setIsMobileMenuOpen(false)}
                  className="block w-full text-left px-6 py-4 text-lg font-semibold text-gray-800 hover:bg-gray-50 transition-colors duration-200"
                >
                  <i className="ri-gift-line mr-3 text-xl text-brand"></i>
                  優惠活動
                </Link>

                <Link
                  to="/community"
                  onClick={() => setIsMobileMenuOpen(false)}
                  className="block w-full text-left px-6 py-4 text-lg font-semibold text-gray-800 hover:bg-gray-50 transition-colors duration-200"
                >
                  <i className="ri-article-line mr-3 text-xl text-brand"></i>
                  LUCISSI Talk
                </Link>

                <Link
                  to="/about"
                  onClick={() => setIsMobileMenuOpen(false)}
                  className="block w-full text-left px-6 py-4 text-lg font-semibold text-gray-800 hover:bg-gray-50 transition-colors duration-200"
                >
                  <i className="ri-book-open-line mr-3 text-xl text-brand"></i>
                  關於我們
                </Link>
              </div>

              {/* 用戶選單（已登入；未登入的登入入口在選單最上方） */}
              {user && (
              <div className="pt-2">
                    {/* ph-no-capture：會員姓名與 Email 不進入 PostHog 畫面錄影（src/lib/posthog.ts） */}
                    <div className="px-6 py-4 bg-gray-50 border-b border-gray-200 ph-no-capture">
                      <div
                        className="font-semibold text-base text-gray-800 truncate"
                        title={hasDistinctName ? userDisplayName : (user.email || '會員')}
                      >
                        {hasDistinctName ? userDisplayName : (user.email || '會員')}
                      </div>
                      {hasDistinctName ? (
                        <div
                          className="text-sm text-gray-500 mt-1 truncate"
                          title={user.email}
                        >
                          {user.email}
                        </div>
                      ) : (
                        <div className="text-sm text-brand mt-1 font-medium">一般會員</div>
                      )}
                    </div>
                    <Link
                      to="/profile"
                      onClick={() => setIsMobileMenuOpen(false)}
                      className="block w-full text-left px-6 py-4 text-base text-gray-700 hover:bg-gray-50 transition-colors duration-200 flex items-center"
                    >
                      <i className="ri-user-line mr-3 text-xl text-brand"></i>
                      會員中心
                    </Link>
                    <Link
                      to="/profile?tab=orders"
                      onClick={() => setIsMobileMenuOpen(false)}
                      className="block w-full text-left px-6 py-4 text-base text-gray-700 hover:bg-gray-50 transition-colors duration-200 flex items-center"
                    >
                      <i className="ri-shopping-bag-line mr-3 text-xl text-brand"></i>
                      訂單查詢
                    </Link>
                    <Link
                      to="/profile?tab=favorites"
                      onClick={() => setIsMobileMenuOpen(false)}
                      className="block w-full text-left px-6 py-4 text-base text-gray-700 hover:bg-gray-50 transition-colors duration-200 flex items-center"
                    >
                      <i className="ri-heart-line mr-3 text-xl text-brand"></i>
                      我的收藏
                    </Link>
                    <button
                      onClick={() => {
                        setIsMobileMenuOpen(false);
                        handleLogout();
                      }}
                      className="block w-full text-left px-6 py-4 text-base text-gray-700 hover:bg-gray-50 transition-colors duration-200 flex items-center border-t border-gray-200"
                    >
                      <i className="ri-logout-box-line mr-3 text-xl text-brand"></i>
                      登出
                    </button>
              </div>
              )}
            </nav>
          </div>
        </div>
      )}

      {/* Search Overlay */}
      <SearchOverlay
        isOpen={isSearchOverlayOpen}
        onClose={() => setIsSearchOverlayOpen(false)}
      />

      {/* Authentication Modal */}
      <AuthModal
        isOpen={isAuthModalOpen}
        onClose={() => setIsAuthModalOpen(false)}
        mode={authMode}
        onSwitchMode={setAuthMode}
      />

      <style>{`
        @keyframes slideUp {
          from {
            transform: translateY(100%);
          }
          to {
            transform: translateY(0);
          }
        }
      `}</style>
    </>
  );
}
