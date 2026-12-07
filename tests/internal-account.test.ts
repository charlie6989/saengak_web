import { readFileSync } from 'node:fs';
import { describe, expect, it, vi } from 'vitest';
import { excludeInternalAccountTraffic, isInternalAccount } from '../src/lib/internalAccount';

describe('internal accounts are left out of analytics', () => {
  it('treats admins and accounts flagged analytics_internal as ours', () => {
    expect(isInternalAccount({ app_metadata: { role: 'admin' } })).toBe(true);
    expect(isInternalAccount({ app_metadata: { analytics_internal: true } })).toBe(true);
    expect(isInternalAccount({ app_metadata: { provider: 'google' } })).toBe(false);
    expect(isInternalAccount({ app_metadata: { analytics_internal: 'true' } })).toBe(false);
    expect(isInternalAccount(null)).toBe(false);
  });

  it('marks the browser and stops PostHog only for our accounts', () => {
    const mark = vi.fn();
    const stop = vi.fn();
    expect(excludeInternalAccountTraffic({ app_metadata: { provider: 'email' } }, mark, stop)).toBe(false);
    expect(mark).not.toHaveBeenCalled();
    expect(excludeInternalAccountTraffic({ app_metadata: { analytics_internal: true } }, mark, stop)).toBe(true);
    expect(mark).toHaveBeenCalledOnce();
    expect(stop).toHaveBeenCalledOnce();
  });

  it('never lets analytics errors break sign-in', () => {
    const failing = () => { throw new Error('boom'); };
    expect(excludeInternalAccountTraffic({ app_metadata: { role: 'admin' } }, failing, failing)).toBe(true);
  });

  it('reads the flag from app_metadata only, not user-editable user_metadata, and ships no account list', () => {
    const source = readFileSync('src/lib/internalAccount.ts', 'utf8');
    expect(source).not.toMatch(/user_metadata\./);
    expect(source).not.toMatch(/@[a-z0-9-]+\.(com|io|tw|me)/i);
    expect(readFileSync('src/contexts/AuthContext.tsx', 'utf8')).toContain('excludeInternalAccountTraffic(user)');
  });
});
