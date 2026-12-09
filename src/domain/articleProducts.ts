/**
 * 文章內商品卡（2026-12-09 加入）。
 *
 * 原因：11/19–12/9 從 Google 進文章的真人訪客多半只看一頁、手機捲不到 25%；
 * 原本的推薦商品放在側欄，手機版排在整篇文章之後，而且固定是前三個有貨商品、和文章主題無關。
 * 改成依文章挑商品，插在正文中：開頭段落之後一張精簡卡（只放第一個商品），文章中段一張完整卡。
 *
 * 商品編號是 CARE Shopify 的數字編號（和 /product/<編號> 網址相同）。沒有列在這裡的文章不插卡，側欄照舊。
 * 談症狀、看醫生的文章（early: false）不在開頭放商品，只在中段放日常用品，避免讀起來像在推薦治療。
 */

export interface ArticleProductPlan {
  /** 依顯示順序；第一個也用在開頭的精簡卡 */
  productIds: string[];
  /** 是否在開頭段落之後放精簡卡 */
  early: boolean;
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
  'safety-shorts-underwear': { productIds: [P.safetyShorts, P.seamlessMidRise, P.iceSilkSeamless], early: true },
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
  /** 開頭段落（第一個 H2 之前）；沒有開頭段落時為空字串，精簡卡不放 */
  intro: string;
  /** 開頭之後到中段 H2 之前 */
  middle: string;
  /** 中段 H2 之後；只有 0–1 個 H2 時為空字串，完整卡放在文末 */
  rest: string;
  hasEarlySlot: boolean;
  hasMidSlot: boolean;
}

/**
 * 依正文最上層區塊切成三段，讓商品卡插在段落之間（不會切到標籤中間）。
 * 精簡卡在第一個 H2 之前（前面要有開頭段落），完整卡在中間那個 H2 之前（至少要有 2 個 H2，且不和精簡卡同一處）。
 */
export function splitArticleBlocks(blocks: ArticleBlock[]): ArticleSplit {
  const h2 = blocks.map((b, i) => (b.tag === 'H2' ? i : -1)).filter((i) => i >= 0);
  const join = (from: number, to: number) => blocks.slice(from, to).map((b) => b.html).join('');

  const earlyAt = h2.length > 0 && h2[0] > 0 ? h2[0] : 0;
  const midIndex = h2.length >= 2 ? h2[Math.floor(h2.length / 2)] : -1;
  const midAt = midIndex > earlyAt ? midIndex : -1;

  if (midAt < 0) {
    return { intro: join(0, earlyAt), middle: join(earlyAt, blocks.length), rest: '', hasEarlySlot: earlyAt > 0, hasMidSlot: false };
  }
  return { intro: join(0, earlyAt), middle: join(earlyAt, midAt), rest: join(midAt, blocks.length), hasEarlySlot: earlyAt > 0, hasMidSlot: true };
}
