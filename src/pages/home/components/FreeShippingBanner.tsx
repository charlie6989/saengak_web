import { Link } from 'react-router-dom';
import { formatTwd, freeShippingRule, hasPickupFreeTier, type ShippingMethods } from '../../../domain/shippingMethods';
import { LUCISSI_MEMBER_PERK_ENABLED } from '../../../lib/memberPerk';
import type { FirstOrderOffer } from '../../../domain/firstOrderOffer';
import { useFirstOrderOffer, useShippingMethods } from '../../../lib/shippingMethods';

/** 免運適用的配送方式：超商取貨未開放時只列兩種宅配。 */
function eligibleMethods(methods: ShippingMethods): string {
  return methods.pickupMethods.length
    ? '宅配與超商取貨'
    : methods.homeMethods.map((method) => method.label).join('、');
}

interface BannerCopy {
  eyebrow: string;
  title: string;
  lead: string;
  notes: string[];
  cta: { label: string; to: string };
}

/**
 * 會員首單免運（店主 2026-12-05：免運比照 lucissi.com，首頁放母站同樣的「Member Perk 首單免運」區塊）。
 * 在 CARE 尚無付款訂單的會員都能領（店主 2026-12-05 比照母站開放所有新會員），條件與 LucissiMemberPerkCard 相同；領取卡片在 /promotion。
 */
const MEMBER_PERK_COPY: BannerCopy = {
  eyebrow: 'Member Perk',
  title: '首單免運',
  lead: '加入會員即可領取',
  notes: ['登入後領取專屬免運代碼', '不限金額、限本人首次購物使用一次，60 天內有效'],
  cta: { label: '註冊／登入領取代碼', to: '/promotion' },
};

/** 首單免運（店主 2026-12-20：不用註冊、滿 NT$199）。Shopify 折扣啟用時優先顯示，取代會員領碼。 */
function firstOrderCopy(offer: FirstOrderOffer, methods: ShippingMethods): BannerCopy {
  return {
    eyebrow: 'First Order',
    title: '首單免運',
    lead: offer.minSpend > 0 ? `滿 ${formatTwd(offer.minSpend)} 就免運，不用註冊` : '不用註冊，也不限金額',
    notes: ['購物車自動套用，不必輸入代碼', `${eligibleMethods(methods)}皆適用，限首次購物使用一次`],
    cta: { label: '開始選購', to: '/products' },
  };
}

/** 會員首單免運關閉時改顯示滿額免運（門檻與配送方式讀 site_settings）。 */
function thresholdCopy(methods: ShippingMethods): BannerCopy {
  return {
    eyebrow: 'Free Shipping',
    title: '滿額免運',
    lead: freeShippingRule(methods),
    notes: [
      ...(hasPickupFreeTier(methods) ? [] : [`${eligibleMethods(methods)}皆適用`]),
      '使用折扣碼時，免運資格以結帳頁計算為準',
    ],
    cta: { label: '開始選購', to: '/products' },
  };
}

/**
 * 首頁免運區塊（店主 2026-12-04：參考 LUCISSI 母站首頁的會員首單免運區塊）。
 * 放在頁面寬度內、上下留白；桌機左 1/3 淺米色塊、右 2/3 照片（平板各半），照片與主視覺左右相反，避免兩張照片上下相接；
 * 色塊與桌機頁首同色（店主要求顏色融入網頁）。大字加一行底線連結；手機照片在上、色塊在下。
 * 順序：首單免運（Shopify 折扣啟用）→ 會員首單免運 → 滿額免運。內容由呼叫端傳入，方便測試。
 */
export function FreeShippingBannerView({ methods, memberPerk, firstOrderOffer = null }: { methods: ShippingMethods; memberPerk: boolean; firstOrderOffer?: FirstOrderOffer | null }) {
  const copy = firstOrderOffer ? firstOrderCopy(firstOrderOffer, methods) : memberPerk ? MEMBER_PERK_COPY : thresholdCopy(methods);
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
          <p className="font-display text-xl font-normal italic text-mauve md:text-[26px]">{copy.eyebrow}</p>
          <h2 id="free-shipping-title" className="mt-2 whitespace-nowrap font-serif font-normal text-brand text-[40px] leading-[1.15] tracking-[0.04em] md:mt-3 md:text-[52px] xl:text-[64px]">
            {copy.title}
          </h2>
          <p className="mt-4 text-balance text-sm text-charcoal tracking-[0.06em] md:text-base">{copy.lead}</p>
          <p className="mt-1.5 text-xs leading-5 tracking-[0.04em] text-gray-500 md:text-sm md:leading-6">
            {/* 只在「，」「、」後換行，避免手機最後一個字單獨一行（例如「效」） */}
            {copy.notes.map((note) => (
              <span key={note} className="block">
                {note.split(/(?<=[，、])/).map((phrase) => (
                  <span key={phrase} className="inline-block">{phrase}</span>
                ))}
              </span>
            ))}
          </p>
          <Link
            to={copy.cta.to}
            className="mt-6 inline-flex min-h-11 items-center text-sm tracking-[0.08em] text-brand underline decoration-brand/40 underline-offset-[6px] md:mt-8"
          >
            {copy.cta.label}
          </Link>
        </div>
      </div>
    </section>
  );
}

/** 首頁免運區塊：會員首單免運開啟與否由 VITE_PUBLIC_LUCISSI_MEMBER_PERK_ENABLED 決定。 */
export default function FreeShippingBanner() {
  const methods = useShippingMethods();
  const firstOrderOffer = useFirstOrderOffer();
  return <FreeShippingBannerView methods={methods} memberPerk={LUCISSI_MEMBER_PERK_ENABLED} firstOrderOffer={firstOrderOffer} />;
}
