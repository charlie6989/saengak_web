import { describe, expect, it } from 'vitest';
import { ARTICLE_PRODUCTS, articleProductPlan, orderPlannedProducts, splitArticleBlocks, type ArticleBlock } from './articleProducts';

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

  it('keeps symptom and doctor articles free of the early card', () => {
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
  it('puts the early slot before the first H2 and the mid slot before the middle H2', () => {
    const blocks = [b('P', 'intro'), b('H2', 'a'), b('P'), b('H2', 'b'), b('P'), b('H2', 'c'), b('P'), b('H2', 'd'), b('P')];
    const split = splitArticleBlocks(blocks);
    expect(split.intro).toBe('<p>intro</p>');
    expect(split.middle.startsWith('<h2>a</h2>')).toBe(true);
    expect(split.rest.startsWith('<h2>c</h2>')).toBe(true);
    expect(split.hasEarlySlot).toBe(true);
    expect(split.hasMidSlot).toBe(true);
    expect(split.intro + split.middle + split.rest).toBe(blocks.map((x) => x.html).join(''));
  });

  it('has no early slot when the article starts with an H2', () => {
    const split = splitArticleBlocks([b('H2', 'a'), b('P'), b('H2', 'b'), b('P')]);
    expect(split.hasEarlySlot).toBe(false);
    expect(split.intro).toBe('');
    expect(split.hasMidSlot).toBe(true);
    expect(split.rest.startsWith('<h2>b</h2>')).toBe(true);
  });

  it('falls back to the end of the article with fewer than two H2', () => {
    const blocks = [b('P', 'intro'), b('H2', 'a'), b('P')];
    const split = splitArticleBlocks(blocks);
    expect(split.hasEarlySlot).toBe(true);
    expect(split.hasMidSlot).toBe(false);
    expect(split.rest).toBe('');
    expect(split.intro + split.middle).toBe(blocks.map((x) => x.html).join(''));
  });

  it('keeps everything in one piece when there are no H2', () => {
    const split = splitArticleBlocks([b('P'), b('P')]);
    expect(split).toEqual({ intro: '', middle: '<p>P</p><p>P</p>', rest: '', hasEarlySlot: false, hasMidSlot: false });
  });
});
