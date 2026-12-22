import { Link } from 'react-router-dom';
import { heroImageSrc, homeHero } from '../../../content/homeHero';
import { firstOrderSummary } from '../../../content/promotionGuide';
import { shippingHeadline } from '../../../domain/shippingMethods';
import { useAnnouncedFirstOrderOffer, useShippingMethods } from '../../../lib/shippingMethods';

// 首頁主視覺（店主 2026-12-04：參考 LUCISSI 母站現在的 banner，不輪播）。
// 桌機左半照片、右半與頁面同色的象牙色塊（店主：顏色要融入網頁、不突兀；照片右緣本身接近象牙色）：英文斜體小標、大字標題、一句說明、白色分類按鈕、一行免運底線連結。
// 手機照片在上、色塊在下。平板寬度（768–1023）色塊只有一半寬，標題縮小、按鈕兩欄，避免斷行。
// 免運連結（2026-12-22）：首單免運啟用時改寫「首次購物滿 NT$199 免運，不用註冊」並連到優惠頁，
// 原本寫一般門檻「超商 NT$699、宅配 NT$1,500」，和頂部公告列的首單 NT$199 不同，新客分不清哪個才對。
export default function HeroSection() {
  const shipping = useShippingMethods();
  const firstOrderOffer = useAnnouncedFirstOrderOffer();
  return (
    <section aria-label="LUCISSI CARE 日常照護主題">
      <div className="grid overflow-hidden md:h-[min(78vh,640px)] md:grid-cols-2 md:grid-rows-1">
        <img
          src={heroImageSrc(homeHero.image)}
          alt={homeHero.alt}
          width={930}
          height={1072}
          fetchPriority="high"
          decoding="async"
          className="aspect-8/7 w-full object-cover md:aspect-auto md:h-full md:min-h-0"
          style={{ objectPosition: homeHero.position }}
        />
        <div className="flex flex-col items-center justify-center bg-ivory px-6 py-10 text-center text-charcoal md:px-10 md:py-12">
          <p className="font-display text-xl font-normal italic text-mauve md:text-[26px]">{homeHero.eyebrow}</p>
          <h1 className="mt-2 whitespace-nowrap font-serif font-normal text-brand text-[32px] leading-[1.2] tracking-[0.04em] md:mt-3 md:text-[30px] lg:text-[44px] xl:text-[56px]">
            {homeHero.title}
          </h1>
          <p className="mt-3 max-w-[520px] text-balance text-[13px] leading-6 tracking-[0.06em] text-gray-500 md:mt-4 md:text-base md:leading-7">
            {/* 只在「：」「，」後換行，避免詞語被拆開或最後一兩個字單獨一行（正式站 1440 寬度曾剩「天。」） */}
            {homeHero.line.split(/(?<=[：，])/).map((phrase) => (
              <span key={phrase} className="inline-block">{phrase}</span>
            ))}
          </p>
          <nav aria-label="主視覺分類" className="mt-7 w-full max-w-[440px] space-y-2.5 md:mt-9">
            <Link
              to={homeHero.primaryCta.href}
              className="flex min-h-12 w-full items-center justify-center gap-2 whitespace-nowrap rounded-xs bg-brand px-6 text-sm font-semibold tracking-[0.08em] text-white transition-colors hover:bg-brand-hover md:text-[15px]"
            >
              <span>{homeHero.primaryCta.label}</span>
              <span aria-hidden="true">→</span>
            </Link>
            <ul className="grid grid-cols-3 gap-2 md:gap-2.5">
              {homeHero.links.map((link) => (
                <li key={link.href}>
                  <Link
                    to={link.href}
                    className="flex min-h-11 items-center justify-center whitespace-nowrap rounded-xs border border-border bg-white px-2 text-xs tracking-[0.04em] text-charcoal transition-colors hover:border-brand hover:text-brand sm:px-3 sm:text-sm md:text-[15px]"
                  >
                    {link.label}
                  </Link>
                </li>
              ))}
            </ul>
          </nav>
          <Link
            to={firstOrderOffer ? '/promotion' : '/faq'}
            className="mt-5 inline-flex min-h-11 items-center text-[13px] tracking-[0.06em] text-brand underline decoration-brand/40 underline-offset-[6px] md:mt-7 md:text-sm"
            data-testid="hero-shipping-link"
          >
            {firstOrderOffer ? firstOrderSummary(firstOrderOffer.minSpend) : shippingHeadline(shipping)}
          </Link>
        </div>
      </div>
    </section>
  );
}
