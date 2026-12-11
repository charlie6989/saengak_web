import BrandLogo from '../base/BrandLogo';
import { CARE_PILLARS, ENDORSEMENT, resolveCategoryName } from '../../content/carePillars';
import { DEFAULT_FREE_SHIPPING_THRESHOLD, DEFAULT_PICKUP_FREE_SHIPPING_THRESHOLD } from '../../domain/shipping';
import { formatTwd } from '../../domain/shippingMethods';
import { useState, useEffect, useRef, useContext } from 'react';
import { useLocation, useNavigate, Link } from 'react-router-dom';
import { useCart } from '../../contexts/CartContext';
import { AuthContext } from '../../contexts/AuthContext';
import AuthModal from './AuthModal';
import SearchOverlay from './SearchOverlay';
import { trackNavClick, type NavClickTarget } from '../../lib/funnelEvents';

export default function Header() {
  const [isSearchOverlayOpen, setIsSearchOverlayOpen] = useState(false);
  const [isAuthModalOpen, setIsAuthModalOpen] = useState(false);
  const [isUserMenuOpen, setIsUserMenuOpen] = useState(false);
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);
  const [authMode, setAuthMode] = useState<'login' | 'register'>('login');
  const auth = useContext(AuthContext);
  const user = auth?.user ?? null;
  const userMenuRef = useRef<HTMLDivElement>(null);
  const { getTotalItems, setIsCartOpen } = useCart();
  const location = useLocation();
  const navigate = useNavigate();

  const userDisplayName = String(
    user?.user_metadata?.name || user?.user_metadata?.full_name || '',
  ).trim();
  const hasDistinctName = Boolean(userDisplayName && userDisplayName !== user?.email);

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

  const handleUserIconClick = () => {
    if (user) {
      setIsUserMenuOpen(!isUserMenuOpen);
    } else {
      navigate('/login');
    }
  };

  const handleLogout = async () => {
    try {
      await auth?.signOut();
    } catch (err) {
      console.error('Error during sign out:', err);
    }
    setIsUserMenuOpen(false);
    navigate('/');
  };

  // 導覽按鈕點擊記錄裝置與所在頁面，之後流量足夠時用來比較手機頂部列的使用情形
  const trackNav = (target: NavClickTarget, device: 'mobile' | 'desktop') => {
    trackNavClick(target, device, location.pathname);
  };

  const handleCartClick = (device: 'mobile' | 'desktop') => {
    trackNav('cart', device);
    // 選單層級高於購物車抽屜（z-50），開購物車前先收起選單
    setIsMobileMenuOpen(false);
    setIsCartOpen(true);
  };

  const handleSearchIconClick = (device: 'mobile' | 'desktop') => {
    trackNav('search', device);
    setIsMobileMenuOpen(false);
    setIsSearchOverlayOpen(true);
  };

  const handleMobileMenuToggle = () => {
    if (!isMobileMenuOpen) trackNav('menu', 'mobile');
    setIsMobileMenuOpen(!isMobileMenuOpen);
  };

  // 照護入口；舊分類網址（私密護理、貼身穿著、身體保養、輕盈運動…）也會標示對應入口為目前頁面
  const productCategories = CARE_PILLARS.map((pillar) => ({ name: pillar.name, href: `/products?category=${pillar.name}` }));
  const activeCategory = location.pathname === '/products'
    ? resolveCategoryName(new URLSearchParams(location.search).get('category') || '')
    : '';
  const desktopNavClass = (active: boolean) =>
    `text-sm xl:text-base font-semibold transition-colors duration-200 whitespace-nowrap hover:text-brand outline-hidden focus:outline-hidden ${active ? 'text-brand border-b border-brand' : 'text-[#2A2725]'}`;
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
                className="hidden lg:flex items-center justify-center flex-1 gap-5 xl:gap-7"
              >
                <Link
                  to="/products"
                  className={desktopNavClass(location.pathname === '/products' && !activeCategory)}
                >
                  全部商品
                </Link>

                {productCategories.map((category) => (
                  <Link
                    key={category.name}
                    to={category.href}
                    aria-current={activeCategory === category.name ? 'page' : undefined}
                    className={desktopNavClass(activeCategory === category.name)}
                  >
                    {category.name}
                  </Link>
                ))}

                <Link
                  to="/promotion"
                  aria-current={location.pathname === '/promotion' ? 'page' : undefined}
                  className={desktopNavClass(location.pathname === '/promotion')}
                >
                  優惠活動
                </Link>

                <Link
                  to="/community"
                  className={desktopNavClass(location.pathname.startsWith('/community') || location.pathname.startsWith('/blog'))}
                >
                  LUCISSI Talk
                </Link>
              </nav>

              {/* 右側 - 功能圖標（統一 44px 點擊區與 24px 圖示比例） */}
              <div className="flex items-center ml-auto gap-1.5 xl:gap-2">
                {/* 搜尋按鈕 */}
                <button
                  onClick={() => handleSearchIconClick('desktop')}
                  aria-label="開啟商品搜尋"
                  className="flex h-11 w-11 items-center justify-center cursor-pointer transition-colors duration-200 text-[#2A2725] hover:text-brand outline-hidden focus:outline-hidden border-none bg-transparent"
                >
                  <i className="ri-search-line text-2xl leading-none" aria-hidden="true"></i>
                </button>

                {/* 用戶選單 - 桌面版 */}
                <div className="hidden lg:block relative" ref={userMenuRef}>
                  <button
                    onClick={() => {
                      trackNav('account', 'desktop');
                      handleUserIconClick();
                    }}
                    aria-label={user ? '開啟會員選單' : '前往會員登入'}
                    className="flex h-11 w-11 items-center justify-center cursor-pointer transition-colors duration-200 text-[#2A2725] hover:text-brand outline-hidden focus:outline-hidden border-none bg-transparent"
                  >
                    <i className="ri-user-line text-2xl leading-none" aria-hidden="true"></i>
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

                {/* 購物車按鈕 - 桌面版（0 件時隱藏徽章，與手機版一致） */}
                <button
                  onClick={() => handleCartClick('desktop')}
                  aria-label="開啟購物車"
                  data-testid="desktop-cart-button"
                  className="flex h-11 w-11 items-center justify-center cursor-pointer relative transition-colors duration-200 text-[#2A2725] hover:text-brand outline-hidden focus:outline-hidden border-none bg-transparent"
                >
                  <i className="ri-shopping-bag-line text-2xl leading-none" aria-hidden="true"></i>
                  {getTotalItems() > 0 && (
                    <span
                      data-testid="desktop-cart-badge"
                      className="absolute top-0.5 right-0.5 min-w-[18px] h-[18px] px-1 bg-brand text-white flex items-center justify-center text-center text-[11px] font-semibold leading-none"
                    >
                      {getTotalItems()}
                    </span>
                  )}
                </button>
              </div>
            </div>
          </div>
        </div>
      </header>

      {/* 手機版頂部列：左邊選單，中間 Logo，右邊搜尋與購物車；所有頁面一致（2026-12-11 取代底部懸浮導覽列） */}
      <header
        className="lg:hidden fixed top-0 left-0 w-full z-50 bg-blush"
        style={{ marginTop: 'var(--marquee-height)', height: '64px' }}
        data-testid="mobile-header"
      >
        <div className="grid h-16 grid-cols-[1fr_auto_1fr] items-center px-2">
          <div className="flex items-center">
            <button
              type="button"
              onClick={handleMobileMenuToggle}
              aria-label={isMobileMenuOpen ? '關閉主選單' : '開啟主選單'}
              aria-expanded={isMobileMenuOpen}
              data-testid="mobile-menu-button"
              className="flex h-11 w-11 items-center justify-center text-[#2A2725] cursor-pointer border-none bg-transparent outline-hidden focus-visible:outline-2 focus-visible:outline-brand"
            >
              <i className={`${isMobileMenuOpen ? 'ri-close-line' : 'ri-menu-line'} text-2xl leading-none`} aria-hidden="true"></i>
            </button>
          </div>

          <Link to="/" className="flex items-center cursor-pointer" aria-label="LUCISSI CARE 首頁">
            <BrandLogo className="w-[124px]" />
          </Link>

          <div className="flex items-center justify-end">
            <button
              type="button"
              onClick={() => handleSearchIconClick('mobile')}
              aria-label="開啟商品搜尋"
              data-testid="mobile-search-button"
              className="flex h-11 w-11 items-center justify-center text-[#2A2725] cursor-pointer border-none bg-transparent outline-hidden focus-visible:outline-2 focus-visible:outline-brand"
            >
              <i className="ri-search-line text-[22px] leading-none" aria-hidden="true"></i>
            </button>
            <button
              type="button"
              onClick={() => handleCartClick('mobile')}
              aria-label={getTotalItems() > 0 ? `開啟購物車，目前 ${getTotalItems()} 件` : '開啟購物車'}
              data-testid="mobile-cart-button"
              className="relative flex h-11 w-11 items-center justify-center text-[#2A2725] cursor-pointer border-none bg-transparent outline-hidden focus-visible:outline-2 focus-visible:outline-brand"
            >
              <i className="ri-shopping-bag-line text-[22px] leading-none" aria-hidden="true"></i>
              {getTotalItems() > 0 && (
                <span
                  data-testid="mobile-cart-badge"
                  className="absolute top-0.5 right-0.5 min-w-[18px] h-[18px] px-1 bg-brand text-white flex items-center justify-center text-[11px] font-semibold leading-none"
                >
                  {getTotalItems()}
                </span>
              )}
            </button>
          </div>
        </div>
      </header>

      {/* 手機版全屏選單 */}
      {isMobileMenuOpen && (
        <div
          // z-[55]：要蓋過商品頁手機購買列（z-50），選單底部的會員操作才不會被擋住；頂部列不在這個範圍內
          className="fixed inset-x-0 bottom-0 z-[55] lg:hidden"
          style={{ top: 'calc(var(--marquee-height) + 64px)' }}
          data-testid="mobile-menu"
        >
          {/* 背景遮罩 */}
          <div 
            className="absolute inset-0 bg-black/50 backdrop-blur-xs"
            onClick={() => setIsMobileMenuOpen(false)}
          ></div>
          
          {/* 選單內容 - 從頂部列下方展開 */}
          <div
            className="absolute inset-x-0 top-0 max-h-full bg-white shadow-2xl overflow-y-auto"
            style={{ animation: 'slideDown 0.2s ease-out' }}
          >
            <nav className="pt-2 pb-[calc(1.5rem+env(safe-area-inset-bottom))]">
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
        @keyframes slideDown {
          from {
            opacity: 0;
            transform: translateY(-8px);
          }
          to {
            opacity: 1;
            transform: translateY(0);
          }
        }
      `}</style>
    </>
  );
}
