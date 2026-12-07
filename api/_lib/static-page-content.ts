/**
 * 固定頁面（退換貨說明、關於我們、客服中心、優惠活動）的伺服器 HTML 備援內容。
 * 2026-12-08 SEO／GEO 健檢：這些頁的伺服器 HTML 只有標題與一句說明，不執行 JavaScript 的 AI 爬蟲讀不到本文。
 * 文字與頁面共用 src/content 的同一份；不可放頁面上沒有的文字。優惠頁只放固定說明，活動本身從 Supabase 讀，不放。
 */
import type { FallbackBlock } from './crawler-content.js';
import { siteContent } from '../../src/content/site.js';
import { RETURN_POLICY_NOTICE, RETURN_POLICY_SECTIONS } from '../../src/content/returnPolicy.js';
import {
  ABOUT_APPROACH_HEADING,
  ABOUT_BUSINESS_HEADING,
  ABOUT_CLOSING,
  ABOUT_SELECTION_HEADING,
  ABOUT_SELECTION_PRINCIPLES,
  ABOUT_STORY,
  ABOUT_TALK,
} from '../../src/content/about.js';
import { CARE_PILLARS } from '../../src/content/carePillars.js';
import { CUSTOMER_SERVICE_INTRO, CUSTOMER_SERVICE_SELF_HELP } from '../../src/content/customerService.js';
import {
  PROMOTION_FAQS,
  PROMOTION_FAQ_HEADING,
  PROMOTION_FAQ_INTRO,
  PROMOTION_FREE_SHIPPING_HEADING,
  PROMOTION_STEPS,
  PROMOTION_STEPS_HEADING,
  PROMOTION_STEPS_INTRO,
  promotionFreeShippingText,
} from '../../src/content/promotionGuide.js';
import { freeShippingRule, resolveShippingMethods } from '../../src/domain/shippingMethods.js';

const h2 = (text: string): FallbackBlock => ({ kind: 'h2', inlines: [{ text }] });
const h3 = (text: string, href?: string): FallbackBlock => ({ kind: 'h3', inlines: [{ text, href }] });
const p = (text: string): FallbackBlock => ({ kind: 'p', inlines: [{ text }] });
const li = (text: string): FallbackBlock => ({ kind: 'li', inlines: [{ text }] });

/** 公司資料：關於我們與客服中心兩頁都列，欄位名稱與各頁顯示的相同 */
function companyBlocks(labels: { name: string; email: string }): FallbackBlock[] {
  return [
    li(`${labels.name}：${siteContent.legalName}`),
    li(`統一編號：${siteContent.taxId}`),
    li(`登記地址：${siteContent.registeredAddress}`),
    li(`${labels.email}：${siteContent.companyEmail}`),
  ];
}

function returnPolicyBlocks(): FallbackBlock[] {
  return [
    p(`最後更新：${siteContent.contentReviewedAt}`),
    h2(RETURN_POLICY_NOTICE.title),
    p(RETURN_POLICY_NOTICE.body),
    ...RETURN_POLICY_SECTIONS.flatMap((section) => [
      h2(section.heading),
      ...section.paragraphs.map(p),
      ...(section.steps ?? []).map((step, index) => li(`${index + 1}. ${step}`)),
      ...(section.after ?? []).map(p),
    ]),
  ];
}

function aboutBlocks(): FallbackBlock[] {
  return [
    h2(ABOUT_STORY.heading),
    ...ABOUT_STORY.paragraphs.map(p),
    h2(ABOUT_SELECTION_HEADING),
    ...CARE_PILLARS.flatMap((pillar) => [h3(pillar.name, `/products?${new URLSearchParams({ category: pillar.name })}`), p(pillar.description)]),
    h2(ABOUT_APPROACH_HEADING),
    ...ABOUT_SELECTION_PRINCIPLES.flatMap((principle) => [h3(principle.title), p(principle.description)]),
    h2(ABOUT_TALK.heading),
    ...ABOUT_TALK.paragraphs.map(p),
    h2(ABOUT_CLOSING.heading),
    p(ABOUT_CLOSING.body),
    h2(ABOUT_BUSINESS_HEADING),
    ...companyBlocks({ name: '營運公司', email: '公司信箱' }),
  ];
}

function customerServiceBlocks(): FallbackBlock[] {
  return [
    p(CUSTOMER_SERVICE_INTRO),
    h2('客服信箱'),
    p(siteContent.companyEmail),
    p(siteContent.supportContact),
    p(siteContent.supportSafetyNotice),
    h2('營運公司'),
    ...companyBlocks({ name: '公司名稱', email: '電子郵件' }),
    h2('自助查詢'),
    p(CUSTOMER_SERVICE_SELF_HELP),
    p(`最後更新：${siteContent.contentReviewedAt}`),
  ];
}

/** 運費與配送方式用程式預設值，與頁面讀到 site_settings 前顯示的相同（與常見問題頁一致）。 */
function promotionBlocks(): FallbackBlock[] {
  const rule = freeShippingRule(resolveShippingMethods({ pickupEnabled: true }));
  return [
    h2(PROMOTION_FREE_SHIPPING_HEADING),
    p(promotionFreeShippingText(rule)),
    h2(PROMOTION_STEPS_HEADING),
    p(PROMOTION_STEPS_INTRO),
    ...PROMOTION_STEPS.flatMap((step, index) => [h3(`${index + 1}. ${step.title}`), p(step.description)]),
    h2(PROMOTION_FAQ_HEADING),
    p(PROMOTION_FAQ_INTRO),
    ...PROMOTION_FAQS.flatMap((faq) => [h3(faq.q), p(faq.a)]),
  ];
}

const BUILDERS: Record<string, () => FallbackBlock[]> = {
  '/return-policy': returnPolicyBlocks,
  '/about': aboutBlocks,
  '/customer-service': customerServiceBlocks,
  '/promotion': promotionBlocks,
};

export function staticPageBlocks(path: string): FallbackBlock[] | undefined {
  return BUILDERS[path]?.();
}
