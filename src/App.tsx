import { Suspense } from 'react';
import { BrowserRouter } from 'react-router-dom';
import { AppRoutes } from './router';
import { AuthProvider } from './contexts/AuthContext';
import { CartProvider } from './contexts/CartContext';
import { FavoritesProvider } from './contexts/FavoritesContext';
import LazyCartSidebar from './components/feature/LazyCartSidebar';
import ScrollToTop from './components/system/ScrollToTop';
import VercelInsights from './components/system/VercelInsights';
import ErrorBoundary from './components/system/ErrorBoundary';

// 2026-12-01 移除 i18next：站內只掛 I18nextProvider，沒有元件呼叫 t()，卻占主程式約 56 KB。
function App() {
  return (
    <ErrorBoundary>
      <AuthProvider>
        <FavoritesProvider>
          <CartProvider>
            <BrowserRouter>
              <ScrollToTop />
              <ErrorBoundary>
                {/* 頁面程式載入中：顯示與頁面同色的空白畫面，不閃出英文 Loading 字樣，也避免版面跳動 */}
                <Suspense fallback={<div className="min-h-screen bg-[#F7F6F3]" aria-busy="true" aria-label="頁面載入中" />}>
                  <AppRoutes />
                </Suspense>
              </ErrorBoundary>
              <LazyCartSidebar />
              <VercelInsights />
            </BrowserRouter>
          </CartProvider>
        </FavoritesProvider>
      </AuthProvider>
    </ErrorBoundary>
  );
}

export default App;
