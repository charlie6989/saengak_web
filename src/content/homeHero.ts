/**
 * 首頁主視覺輪播（src/pages/home/components/HeroSection.tsx）。
 *
 * 第一張圖是首頁的 LCP 元素。middleware.ts 在首頁的 HTML 加 `<link rel="preload">`（HOME_HERO_PRELOAD_IMAGE），
 * 讓瀏覽器不必等主程式與首頁分塊載完才開始下載（2026-12-01 正式站手機量測：原本第 3.3 秒才開始下載）。
 * 預載不加高優先（見 api/_lib/document-head.ts 的說明）。
 * 換第一張圖時兩邊一起生效。這個檔案也給伺服器端使用，不可引用 React 或瀏覽器專用模組。
 */
export interface HeroSlide {
  image: string;
  position: string;
  label: string;
  title: string;
  description: string;
  link: string;
  action: string;
  alt: string;
}

export const heroSlides: HeroSlide[] = [
  { image: 'home-welcome', position: 'right center', label: 'LUCISSI CARE · BY LUCISSI', title: '貼近身體的日常照護。', description: 'LUCISSI 的日常照護系列：\n私密保養、舒適內搭，與生理期的每一天。', link: '/products', action: '開始選購', alt: '將隨身護理用品放入收納包的日常片刻' },
  { image: 'home-care', position: 'right center', label: 'INTIMATE CARE', title: '私密保養，從溫和開始', description: '清潔、舒緩與修護，為每天的私密日常，多一點安心。', link: '/products?category=私密保養', action: '認識私密保養', alt: 'Saengak 潔淨慕斯與修護噴霧的透光展示' },
  { image: 'home-wear', position: 'right center', label: 'EVERYDAY COMFORT', title: '貼身的，更要舒服', description: '從無痕、純棉到生理期內搭，每天都穿得自在。', link: '/products?category=舒適內搭', action: '探索舒適內搭', alt: '棉質內著自然垂放於柔軟座凳' },
];

export function heroImageSrc(image: string): string {
  return `/images/lucissi-v5/${image}.webp`;
}

/** 首頁 HTML 預先載入的主視覺圖（輪播第一張）。 */
export const HOME_HERO_PRELOAD_IMAGE = heroImageSrc(heroSlides[0].image);
