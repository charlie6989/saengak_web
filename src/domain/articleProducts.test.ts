import { describe, expect, it } from 'vitest';
import { ARTICLE_PRODUCTS, DEFAULT_INTRO_LABEL, articleIntroLabel, articleProductPlan, orderPlannedProducts, splitArticleBlocks, type ArticleBlock } from './articleProducts';

const b = (tag: string, text = tag) => ({ tag, html: `<${tag.toLowerCase()}>${text}</${tag.toLowerCase()}>` }) as ArticleBlock;

describe('articleProductPlan', () => {
  it('returns the plan for a mapped article and null otherwise', () => {
    expect(articleProductPlan('safety-shorts-underwear')?.productIds[0]).toBe('7811245015107');
    expect(articleProductPlan('unknown-article')).toBeNull();
    expect(articleProductPlan(undefined)).toBeNull();
  });

  it('uses numeric product ids only, with no duplicates within an article', () => {
    for (const plan of Object.values(ARTICLE_PRODUCTS)) {
      expect(plan.productIds.every((id) => /^\d+$/.test(id))).toBe(true);
      expect(new Set(plan.productIds).size).toBe(plan.productIds.length);
    }
  });

  it('keeps product cards out of the first section of symptom and doctor articles', () => {
    for (const handle of ['vaginal-discharge-normal-changes', 'recurrent-intimate-discomfort-follow-up', 'intimate-itch-which-doctor', 'intimate-odor-without-shame']) {
      expect(ARTICLE_PRODUCTS[handle].early).toBe(false);
    }
  });
});

describe('orderPlannedProducts', () => {
  it('follows the plan order and drops missing or sold-out products', () => {
    const plan = { productIds: ['1', '2', '3'], early: true };
    const products = [
      { id: 'gid://shopify/Product/3', availableForSale: true },
      { id: 'gid://shopify/Product/2', availableForSale: false },
      { id: 'gid://shopify/Product/1', availableForSale: true },
    ];
    expect(orderPlannedProducts(plan, products).map((p) => p.id)).toEqual(['gid://shopify/Product/1', 'gid://shopify/Product/3']);
  });
});

describe('splitArticleBlocks', () => {
  const blocks = [b('P', 'intro'), b('H2', 'a'), b('P'), b('H2', 'b'), b('P'), b('H2', 'c'), b('P'), b('H2', 'd'), b('P')];
  const whole = blocks.map((x) => x.html).join('');

  it('puts the card after the first section for product articles', () => {
    const split = splitArticleBlocks(blocks, true);
    expect(split.after.startsWith('<h2>b</h2>')).toBe(true);
    expect(split.intro + split.before + split.after).toBe(whole);
  });

  it('puts the card before the middle H2 for symptom articles', () => {
    const split = splitArticleBlocks(blocks, false);
    expect(split.after.startsWith('<h2>c</h2>')).toBe(true);
    expect(split.intro).toBe('');
    expect(split.before + split.after).toBe(whole);
  });

  it('falls back to the end of the article with fewer than two H2', () => {
    expect(splitArticleBlocks([b('P', 'intro'), b('H2', 'a'), b('P')], true)).toEqual({ intro: '<p>intro</p>', before: '<h2>a</h2><p>P</p>', after: '' });
    expect(splitArticleBlocks([b('P'), b('P')], false)).toEqual({ intro: '', before: '<p>P</p><p>P</p>', after: '' });
  });

  it('splits the opening before the first H2 for product articles only', () => {
    expect(splitArticleBlocks(blocks, true).intro).toBe('<p>intro</p>');
    expect(splitArticleBlocks(blocks, true).before.startsWith('<h2>a</h2>')).toBe(true);
    // 沒有 H2，或第一個區塊就是 H2：沒有開頭可切
    expect(splitArticleBlocks([b('P'), b('P')], true).intro).toBe('');
    expect(splitArticleBlocks([b('H2', 'a'), b('P'), b('H2', 'b'), b('P')], true).intro).toBe('');
  });

  it('lists at most three products per article', () => {
    for (const plan of Object.values(ARTICLE_PRODUCTS)) expect(plan.productIds.length).toBeLessThanOrEqual(3);
  });
});

describe('articleIntroLabel', () => {
  it('says the safety shorts have a cotton gusset only when the link goes to them', () => {
    const plan = articleProductPlan('safety-shorts-underwear');
    expect(articleIntroLabel(plan, 'gid://shopify/Product/7811245015107')).toBe('有棉質底襠、可以單穿：');
    // 安全褲缺貨、改連到下一個商品時，不能沿用安全褲的說明
    expect(articleIntroLabel(plan, 'gid://shopify/Product/7811204743235')).toBe(DEFAULT_INTRO_LABEL);
  });

  it('keeps the default label for other articles', () => {
    expect(articleIntroLabel(articleProductPlan('period-underwear-guide'), '7811057942595')).toBe(DEFAULT_INTRO_LABEL);
    expect(articleIntroLabel(null, '7811245015107')).toBe(DEFAULT_INTRO_LABEL);
  });

  it('only labels products that are in the article plan, without the word 純棉', () => {
    for (const plan of Object.values(ARTICLE_PRODUCTS)) {
      if (!plan.introLabel) continue;
      expect(plan.productIds).toContain(plan.introLabel.productId);
      expect(plan.introLabel.text).not.toContain('純棉');
    }
  });
});
