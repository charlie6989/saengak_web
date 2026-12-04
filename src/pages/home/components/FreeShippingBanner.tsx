import { Link } from 'react-router-dom';
import { formatTwd, type ShippingMethods } from '../../../domain/shippingMethods';
import { useShippingMethods } from '../../../lib/shippingMethods';

/** 免運適用的配送方式：超商取貨未開放時只列兩種宅配。 */
function eligibleMethods(methods: ShippingMethods): string {
  return methods.pickupMethods.length
    ? '宅配與超商取貨'
    : methods.homeMethods.map((method) => method.label).join('、');
}

/**
 * 首頁免運區塊（店主 2026-12-04：參考 LUCISSI 母站首頁的會員首單免運區塊）。
 * 放在頁面寬度內、上下留白；桌機左 1/3 淺米色塊、右 2/3 照片（平板各半），照片與主視覺左右相反，避免兩張照片上下相接；
 * 色塊與桌機頁首同色（店主要求顏色融入網頁）。大字加一行底線連結；手機照片在上、色塊在下。
 * 門檻與配送方式由呼叫端傳入，方便測試。
 */
export function FreeShippingBannerView({ methods }: { methods: ShippingMethods }) {
  return (
    <section aria-labelledby="free-shipping-title" className="mx-auto max-w-7xl px-6 py-10 md:py-16">
      {/* 與主視覺之間留白、寬度與下方區塊一致（店主：兩個 banner 看起來黏在一起）。
          桌機固定高度：grid-rows-1 讓那一列等於容器高度，照片不會撐開壓到下一區。 */}
      <div className="grid overflow-hidden md:h-[min(60vh,480px)] md:grid-cols-2 md:grid-rows-1 lg:grid-cols-3">
        <img
          src="/images/lucissi-v5/promotion-shipping.webp"
          alt="將私密護理用品放進紙盒、準備寄出的包裹"
          width={1920}
          height={1072}
          loading="lazy"
          decoding="async"
          className="aspect-video w-full object-cover md:order-last md:aspect-auto md:h-full md:min-h-0 lg:col-span-2"
          style={{ objectPosition: '30% 50%' }}
        />
        <div className="flex flex-col items-center justify-center bg-blush px-8 py-12 text-center text-charcoal md:py-16">
          <p className="font-display text-xl font-normal italic text-mauve md:text-[26px]">Free Shipping</p>
          <h2 id="free-shipping-title" className="mt-2 whitespace-nowrap font-serif font-normal text-brand text-[40px] leading-[1.15] tracking-[0.04em] md:mt-3 md:text-[52px] xl:text-[64px]">
            滿額免運
          </h2>
          <p className="mt-4 text-sm text-charcoal tracking-[0.06em] md:text-base">單筆滿 {formatTwd(methods.freeShippingThreshold)} 即享免運</p>
          <p className="mt-1.5 text-xs leading-5 tracking-[0.04em] text-gray-500 md:text-sm md:leading-6">
            {eligibleMethods(methods)}皆適用
            <br />
            使用折扣碼時，免運資格以結帳頁計算為準
          </p>
          <Link
            to="/products"
            className="mt-6 inline-flex min-h-11 items-center text-sm tracking-[0.08em] text-brand underline decoration-brand/40 underline-offset-[6px] md:mt-8"
          >
            開始選購
          </Link>
        </div>
      </div>
    </section>
  );
}

/** 首頁免運區塊：門檻與配送方式讀 site_settings，讀到前用程式預設值。 */
export default function FreeShippingBanner() {
  const methods = useShippingMethods();
  return <FreeShippingBannerView methods={methods} />;
}
