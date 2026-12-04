/**
 * 首頁主視覺（src/pages/home/components/HeroSection.tsx）。
 *
 * 2026-12-04 店主要求參考 LUCISSI 母站現在的首頁 banner：不輪播，桌機左半照片、右半整塊品牌色塊，
 * 色塊上是英文斜體小標、大字標題、一句說明、白色分類按鈕與一行免運底線連結（母站 HomeHero.tsx 同樣版型）。
 *
 * 照片是首頁的 LCP 元素。middleware.ts 在首頁的 HTML 加 `<link rel="preload">`（HOME_HERO_PRELOAD_IMAGE），
 * 讓瀏覽器不必等主程式與首頁分塊載完才開始下載（2026-12-01 正式站手機量測：原本第 3.3 秒才開始下載）。
 * 預載不加高優先（見 api/_lib/document-head.ts 的說明）。
 * 換照片時兩邊一起生效。這個檔案也給伺服器端使用，不可引用 React 或瀏覽器專用模組。
 */
import { CARE_PILLARS } from './carePillars.js';

export interface HeroLink {
  label: string;
  href: string;
}

export interface HomeHero {
  image: string;
  position: string;
  alt: string;
  eyebrow: string;
  title: string;
  line: string;
  /** 色塊上的白色按鈕（桌機三欄、手機兩欄） */
  links: HeroLink[];
}

export const homeHero: HomeHero = {
  /** home-welcome 右側 930px 的裁切（原圖左半是留白，半寬色塊旁放不下整張） */
  image: 'home-welcome-split',
  position: '50% 50%',
  alt: '將隨身護理用品放入收納包的日常片刻',
  eyebrow: 'Everyday Close-to-Body Care',
  title: '貼近身體的日常照護',
  line: 'LUCISSI 的日常照護系列：私密保養、舒適內搭，與生理期的每一天。',
  links: [
    ...CARE_PILLARS.map((pillar) => ({ label: pillar.name, href: `/products?category=${pillar.name}` })),
    { label: '全部商品', href: '/products' },
    { label: '精選商品', href: '/best-rated' },
    { label: '優惠活動', href: '/promotion' },
  ],
};

export function heroImageSrc(image: string): string {
  return `/images/lucissi-v5/${image}.webp`;
}

/** 首頁 HTML 預先載入的主視覺圖。 */
export const HOME_HERO_PRELOAD_IMAGE = heroImageSrc(homeHero.image);
