import { describe, expect, it } from 'vitest';
import { pickPillarArticles, pillarArticlesIntro } from './pillarArticles';
import { CARE_PILLARS } from '../content/carePillars';

const a = (handle: string, tags: string[] = []) => ({ handle, tags });

describe('pickPillarArticles', () => {
  const pillar = { articleHandles: ['c', 'missing', 'a'], articleTags: ['選購指南'] };

  it('lists the pillar articles in their set order, then fills by matching tags', () => {
    const picked = pickPillarArticles([a('a'), a('b'), a('c'), a('d', ['選購指南'])], pillar);
    expect(picked.map((item) => item.handle)).toEqual(['c', 'a', 'd']);
  });

  it('keeps the original order among articles with the same tag score', () => {
    const picked = pickPillarArticles([a('x'), a('y'), a('z')], { articleHandles: [], articleTags: [] }, 2);
    expect(picked.map((item) => item.handle)).toEqual(['x', 'y']);
  });

  it('gives every care pillar three distinct set articles', () => {
    for (const care of CARE_PILLARS) {
      expect(care.articleHandles).toHaveLength(3);
      expect(new Set(care.articleHandles).size).toBe(3);
    }
  });

  it('words the intro for pillars with and without products', () => {
    expect(pillarArticlesIntro({ name: '舒適內搭' }, true).heading).toBe('更多舒適內搭的日常');
    expect(pillarArticlesIntro({ name: '舒適內搭' }, false).heading).toBe('舒適內搭，正在準備中');
  });
});
