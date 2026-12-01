import { lazy, Suspense, useEffect, useState } from 'react';
import { useCart } from '../../contexts/CartContext';

/**
 * 購物車側欄第一次打開時才載入（2026-12-01）。
 *
 * CartSidebar 連同登入視窗、門市選擇、Turnstile 等約 50 KB，原本在主程式裡，每個頁面一進站都要下載、執行，
 * 但大多數訪客不會打開購物車。改成第一次打開才載入，之後保持掛載（側欄內的狀態不因關閉而重置，與原本相同）。
 *
 * 不在背景預先載入：分塊載入失敗會觸發 vite:preloadError → 整頁重新載入（src/main.tsx），
 * 背景預載在網路不穩時可能讓正在閱讀的頁面突然重載。
 * 程式下載期間先顯示同樣的遮罩與側欄外框，點擊遮罩可關閉。
 */
const CartSidebar = lazy(() => import('./CartSidebar'));

function CartSidebarShell({ onClose }: { onClose: () => void }) {
  return (
    <>
      <div className="fixed inset-0 bg-black/50 z-40 transition-opacity" onClick={onClose} />
      <div
        className="fixed right-0 top-0 h-full w-full sm:w-[420px] bg-white shadow-2xl z-50 flex flex-col animate-slide-in"
        aria-busy="true"
        aria-label="購物車載入中"
      >
        <div className="flex items-center justify-between px-6 py-4 border-b border-gray-200 bg-white">
          <h2 className="text-lg font-bold text-gray-900" style={{ fontFamily: 'Noto Sans TC, sans-serif' }}>
            購物車
          </h2>
          <button
            onClick={onClose}
            className="w-9 h-9 flex items-center justify-center hover:bg-gray-100 rounded-lg transition-colors cursor-pointer text-gray-500 hover:text-gray-900"
            aria-label="關閉購物車"
          >
            <span className="text-2xl leading-none" aria-hidden="true">×</span>
          </button>
        </div>
      </div>
    </>
  );
}

export default function LazyCartSidebar() {
  const { isCartOpen, setIsCartOpen } = useCart();
  const [hasOpened, setHasOpened] = useState(isCartOpen);

  useEffect(() => {
    if (isCartOpen) setHasOpened(true);
  }, [isCartOpen]);

  if (!hasOpened && !isCartOpen) return null;

  return (
    <Suspense fallback={isCartOpen ? <CartSidebarShell onClose={() => setIsCartOpen(false)} /> : null}>
      <CartSidebar />
    </Suspense>
  );
}
