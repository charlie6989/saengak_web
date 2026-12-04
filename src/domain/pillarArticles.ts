import type { CarePillar } from '../content/carePillars.js';

/** 分類頁「LUCISSI Talk」區塊的文章數。 */
export const PILLAR_ARTICLE_COUNT = 3;

type PillarArticleChoice = Pick<CarePillar, 'articleHandles' | 'articleTags'>;

/**
 * 分類頁的相關文章：先依面向指定的文章（依 `articleHandles` 順序），
 * 不足時依文章標籤相符數補上，同分數維持原順序。分類頁與爬蟲備援內容共用，兩邊列出的文章相同。
 */
export function pickPillarArticles<T extends { handle: string; tags: readonly string[] }>(
  articles: T[],
  pillar: PillarArticleChoice,
  count = PILLAR_ARTICLE_COUNT,
): T[] {
  const preferred = pillar.articleHandles
    .map((handle) => articles.find((article) => article.handle === handle))
    .filter((article): article is T => Boolean(article));
  const score = (article: T) => article.tags.filter((tag) => pillar.articleTags.includes(tag)).length;
  const rest = articles
    .map((article, index) => ({ article, index, score: score(article) }))
    .filter(({ article }) => !preferred.includes(article))
    .sort((a, b) => b.score - a.score || a.index - b.index)
    .map(({ article }) => article);
  return [...preferred, ...rest].slice(0, count);
}

/** 文章區塊的標題與引言。有商品時是延伸閱讀，沒有商品時說明系列準備中。 */
export function pillarArticlesIntro(pillar: Pick<CarePillar, 'name'>, hasProducts: boolean): { heading: string; intro: string } {
  return hasProducts
    ? { heading: `更多${pillar.name}的日常`, intro: '挑選之前，先從這幾篇文章認識怎麼選、怎麼照顧。' }
    : {
      heading: `${pillar.name}，正在準備中`,
      intro: '我們正在為這個系列細心挑選。在那之前，先從這幾篇文章，認識照顧自己的不同方式。',
    };
}
