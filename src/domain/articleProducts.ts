/**
 * 文章內商品卡（2026-12-09 加入，2026-12-10 改為每篇一張）。
 *
 * 原因：11/19–12/9 從 Google 進文章的真人訪客多半只看一頁、手機捲不到 25%；
 * 原本的推薦商品放在側欄，手機版排在整篇文章之後，而且固定是前三個有貨商品、和文章主題無關。
 * 改成依文章挑商品，插在正文中。12/9 版本在開頭之後放精簡卡、中段再放完整卡，手機上連同文末側欄同一組商品出現三次，
 * 店主覺得太多、圖太小，12/10 改成每篇只放一張大圖卡：一般文章放在第一個章節之後，談症狀的文章放在中段。
 *
 * 商品編號是 CARE Shopify 的數字編號（和 /product/<編號> 網址相同）。沒有列在這裡的文章不插卡，側欄照舊。
 * 談症狀、看醫生的文章（early: false）不在前段放商品，只在中段放日常用品，避免讀起來像在推薦治療。
 */

export interface ArticleProductPlan {
  /** 依顯示順序，最多 3 個 */
  productIds: string[];
  /** true：卡片放在第一個章節之後；false（談症狀的文章）：放在中段 */
  early: boolean;
  /**
   * 開頭商品文字連結的前導字，只在連到這個商品時使用（缺貨換成下一個商品時改回預設「看相關款式：」）。
   * 2026-12-23：安全褲文章的搜尋字詞幾乎都是「安全褲還要穿內褲嗎」，結論是「有棉質底襠的可以單穿」，
   * 連結直接說明這件就是有棉質底襠、可以單穿的款式（與商品頁副標一致）。
   */
  introLabel?: { productId: string; text: string };
}

export const DEFAULT_INTRO_LABEL = '看相關款式：';

/** 開頭商品文字連結的前導字。 */
export function articleIntroLabel(plan: ArticleProductPlan | null, productId: string | undefined): string {
  if (!plan?.introLabel || !productId) return DEFAULT_INTRO_LABEL;
  return shortId(productId) === plan.introLabel.productId ? plan.introLabel.text : DEFAULT_INTRO_LABEL;
}

const P = {
  safetyShorts: '7811245015107', // 冰絲無痕平口安全褲 裙裝內搭
  seamlessMidRise: '7811204743235', // 隱形中腰無痕內褲 熱壓切邊 雙層底襠
  iceSilkSeamless: '7811043393603', // 冰絲無痕中腰三角褲
  laceSeamless: '7811229483075', // 中腰蕾絲無痕內褲
  cottonRib: '7811021570115', // 螺紋低腰棉質比基尼褲 純棉雙層底襠
  cottonLace: '7811040182339', // 法式蕾絲滾邊棉質三角褲 純棉雙層底襠
  periodPanty: '7811057942595', // 棉質高腰防漏生理褲
  razor: '7811151855683', // 私密處除毛刀
  mousse: '7819899994179', // Saengak 私密處清潔慕斯
  wipes: '7819900551235', // Saengak 益生菌私密養膚濕巾
  spray: '7819995545667', // Saengak 私密雙層修護精華噴霧
  gel: '7828435107907', // Saengak 益生菌私密凝膠
  soothingSet: '7829163966531', // Saengak 益生菌舒緩養膚組
  cleanseSet: '7829164752963', // Saengak 潔淨調理舒緩組
} as const;

export const ARTICLE_PRODUCTS: Readonly<Record<string, ArticleProductPlan>> = {
  'safety-shorts-underwear': {
    productIds: [P.safetyShorts, P.seamlessMidRise, P.iceSilkSeamless],
    early: true,
    introLabel: { productId: P.safetyShorts, text: '有棉質底襠、可以單穿：' },
  },
  'seamless-underwear-pros-cons': { productIds: [P.seamlessMidRise, P.iceSilkSeamless, P.laceSeamless], early: true },
  'cotton-vs-ice-silk-underwear': { productIds: [P.cottonRib, P.iceSilkSeamless, P.cottonLace], early: true },
  'period-underwear-guide': { productIds: [P.periodPanty, P.wipes], early: true },
  'period-cleansing-pad-change': { productIds: [P.wipes, P.mousse, P.periodPanty], early: true },
  'intimate-shaving-razor-guide': { productIds: [P.razor, P.spray], early: true },
  'intimate-cleansing-less-irritation': { productIds: [P.mousse, P.cleanseSet], early: true },
  'intimate-cleanser-how-to-choose': { productIds: [P.mousse, P.cleanseSet], early: true },
  'intimate-products-purpose-guide': { productIds: [P.mousse, P.gel, P.wipes], early: true },
  'intimate-care-trial-fatigue': { productIds: [P.cleanseSet, P.soothingSet], early: true },
  'intimate-odor-without-shame': { productIds: [P.mousse, P.wipes, P.cottonRib], early: false },
  'vaginal-discharge-normal-changes': { productIds: [P.cottonRib, P.mousse], early: false },
  'recurrent-intimate-discomfort-follow-up': { productIds: [P.cottonRib, P.mousse], early: false },
  'intimate-itch-which-doctor': { productIds: [P.cottonRib, P.mousse], early: false },
};

export function articleProductPlan(handle: string | undefined): ArticleProductPlan | null {
  if (!handle) return null;
  return ARTICLE_PRODUCTS[handle] ?? null;
}

/** 依計畫的順序排列讀到的商品，略過讀不到或缺貨的。 */
export function orderPlannedProducts<T extends { id: string; availableForSale: boolean }>(plan: ArticleProductPlan, products: T[]): T[] {
  const byId = new Map(products.map((p) => [shortId(p.id), p]));
  return plan.productIds
    .map((id) => byId.get(id))
    .filter((p): p is T => Boolean(p && p.availableForSale));
}

function shortId(id: string): string {
  const match = /(\d+)$/.exec(id);
  return match ? match[1] : id;
}

export interface ArticleBlock {
  /** 大寫標籤名稱，例如 'H2'、'P' */
  tag: string;
  html: string;
}

export interface ArticleSplit {
  /**
   * 第一個 H2 之前的開頭（只有 early 的文章才切出來，其餘為空字串）。
   * 2026-12-17：從 Google 進文章的人常在開頭讀完結論就離開（停留 7–9 秒），捲不到商品卡，
   * 所以開頭之後先放一行商品文字連結（ArticleIntroProductLink）。
   */
  intro: string;
  /** 商品卡之前的正文（不含 intro） */
  before: string;
  /** 商品卡之後的正文；卡片放在文末時為空字串 */
  after: string;
}

/**
 * 依正文最上層區塊切段，商品卡插在 before 與 after 之間（不會切到標籤中間）。
 * early 的文章另把第一個 H2 之前的開頭切成 intro，後面接一行商品文字連結。
 * early：放在第二個 H2 之前（讀完第一個章節）；否則放在中間那個 H2 之前。
 * 不足兩個 H2 時放在文末。
 */
export function splitArticleBlocks(blocks: ArticleBlock[], early: boolean): ArticleSplit {
  const h2 = blocks.map((b, i) => (b.tag === 'H2' ? i : -1)).filter((i) => i >= 0);
  const join = (from: number, to: number) => blocks.slice(from, to).map((b) => b.html).join('');
  const at = h2.length < 2 ? blocks.length : early ? h2[1] : h2[Math.floor(h2.length / 2)];
  // 開頭至少要有一個區塊才切；談症狀的文章（early: false）開頭不放商品
  const introEnd = early && h2.length > 0 ? h2[0] : 0;
  return { intro: join(0, introEnd), before: join(introEnd, at), after: join(at, blocks.length) };
}
