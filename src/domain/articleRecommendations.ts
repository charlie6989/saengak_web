import {
  CARE_PILLARS,
  belongsToCarePillar,
  getCarePillar,
  type CareClassifiable,
  type CarePillar,
  type CarePillarId,
} from '../content/carePillars';
import { isProductSoldOut, sortAvailableFirst } from './algorithms';

export interface ArticleRecommendContext {
  handle?: string | null;
  title?: string | null;
  tags?: string[] | null;
}

export interface ArticleProductCandidate extends CareClassifiable {
  id: string;
  name: string;
  price: number;
  originalPrice?: number;
  image: string;
  availableForSale?: boolean;
  variants?: Array<{ availableForSale?: boolean; quantityAvailable?: number }>;
}

interface TopicRule {
  pattern: RegExp;
  pillarId: CarePillarId;
  keywords: string[];
  subtitle: string;
}

const TOPIC_RULES: TopicRule[] = [
  {
    pattern: /safety-shorts|安全褲/i,
    pillarId: 'comfort',
    keywords: ['安全褲', '平口', '無痕', '冰絲'],
    subtitle: '棉質底襠與無痕透氣版型，日常搭裙更自在',
  },
  {
    pattern: /seamless-underwear|無痕內褲/i,
    pillarId: 'comfort',
    keywords: ['無痕', '冰絲', '波浪邊', '安全褲'],
    subtitle: '貼身不卡痕的冰絲與輕盈無痕內搭',
  },
  {
    pattern: /cotton-vs-ice-silk|純棉內褲|棉質內褲|冰絲內褲/i,
    pillarId: 'comfort',
    keywords: ['棉質', '冰絲', '雲朵', '無痕'],
    subtitle: '親膚棉質與透氣冰絲，依季節與穿搭挑選',
  },
  {
    pattern: /period-underwear|生理褲/i,
    pillarId: 'period',
    keywords: ['生理褲', '防漏', '護衣袋', '濕巾'],
    subtitle: '生理期日夜防漏內著與隨身照護好物',
  },
  {
    pattern: /period-cleansing|衛生棉|生理期/i,
    pillarId: 'period',
    keywords: ['濕巾', '慕斯', '生理褲', '噴霧'],
    subtitle: '生理期外出清潔與居家溫和護理選品',
  },
  {
    pattern: /shaving|razor|除毛/i,
    pillarId: 'intimate',
    keywords: ['除毛刀', '凝膠', '噴霧', '慕斯'],
    subtitle: '溫和修整工具與修整後的日常舒緩保濕',
  },
  {
    pattern: /cleanser|cleansing|odor|discharge|itch|清潔|異味|白帶|私密處癢|保濕/i,
    pillarId: 'intimate',
    keywords: ['慕斯', '濕巾', '噴霧', '凝膠'],
    subtitle: '日常溫和清潔與保濕舒緩護理選品',
  },
];

export interface ArticleRecommendationPlan<T> {
  pillar: CarePillar;
  heading: string;
  subtitle: string;
  ctaLabel: string;
  ctaHref: string;
  products: T[];
}

export function matchArticleTopic(article: ArticleRecommendContext | null | undefined): {
  pillar: CarePillar;
  keywords: string[];
  subtitle: string;
} {
  const handle = (article?.handle || '').trim();
  const title = (article?.title || '').trim();
  const tags = Array.isArray(article?.tags) ? article.tags.join(' ') : '';
  const combined = `${handle} ${title} ${tags}`;

  for (const rule of TOPIC_RULES) {
    if (rule.pattern.test(combined)) {
      return {
        pillar: getCarePillar(rule.pillarId),
        keywords: rule.keywords,
        subtitle: rule.subtitle,
      };
    }
  }

  // 次優先：對照 CARE_PILLARS.articleHandles（與分類頁文章清單雙向一致）
  if (handle) {
    const byHandle = CARE_PILLARS.find((pillar) => pillar.articleHandles.includes(handle));
    if (byHandle) {
      return {
        pillar: byHandle,
        keywords: [],
        subtitle: byHandle.teaser,
      };
    }
  }

  // 預設回退至私密保養
  const fallback = getCarePillar('intimate');
  return {
    pillar: fallback,
    keywords: ['慕斯', '濕巾', '凝膠', '噴霧'],
    subtitle: fallback.teaser,
  };
}

/**
 * 依專欄文章主題挑選最相關、有貨優先的日常選品。
 * 先比對關鍵字命中度，再看是否屬於對應照護分類，確保「安全褲文推安全褲、生理期文推生理褲」。
 */
export function selectArticleRecommendedProducts<T extends ArticleProductCandidate>(
  article: ArticleRecommendContext | null | undefined,
  products: T[],
  limit = 3,
): ArticleRecommendationPlan<T> {
  const { pillar, keywords, subtitle } = matchArticleTopic(article);
  const availableFirst = sortAvailableFirst(products || []);

  const scored = availableFirst.map((product, index) => {
    const soldOut = isProductSoldOut(product);
    const haystack = `${product.name || ''} ${product.title || ''} ${product.productType || ''} ${(product.tags || []).join(' ')}`.toLowerCase();

    let score = soldOut ? -100 : 20;
    if (belongsToCarePillar(product, pillar.id)) {
      score += 10;
    }

    keywords.forEach((kw, kwIndex) => {
      if (haystack.includes(kw.toLowerCase())) {
        // 越前面的優先關鍵字權重越高
        score += Math.max(4, 14 - kwIndex * 3);
      }
    });

    return { product, score, index };
  });

  scored.sort((a, b) => b.score - a.score || a.index - b.index);

  return {
    pillar,
    heading: `本篇相關選品｜${pillar.name}`,
    subtitle,
    ctaLabel: `逛全部${pillar.name}`,
    ctaHref: `/products?category=${encodeURIComponent(pillar.name)}`,
    products: scored.slice(0, Math.max(0, limit)).map((entry) => entry.product),
  };
}
