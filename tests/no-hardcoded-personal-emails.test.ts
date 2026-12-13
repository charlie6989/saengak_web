import { readdirSync, readFileSync, statSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';

// 2026-12-14：後台曾把管理員的個人 email 寫死在程式碼（會進公開 repo 與正式站 JS）。
// 權限只看伺服器端 app_metadata.role；程式碼裡不應再出現未遮蔽的個人信箱。
const PERSONAL_EMAIL = /[A-Za-z0-9._%+*-]+@(?:gmail\.com|yahoo\.com(?:\.tw)?|hotmail\.com|outlook\.com|icloud\.com)/g;

function sourceFiles(dir: string): string[] {
  return readdirSync(dir).flatMap((name) => {
    const path = join(dir, name);
    if (statSync(path).isDirectory()) return sourceFiles(path);
    return /\.(ts|tsx|mjs|js)$/.test(name) && !/\.test\./.test(name) ? [path] : [];
  });
}

describe('no hardcoded personal emails', () => {
  it('api/ and src/ contain no unmasked personal email addresses', () => {
    const found = ['api', 'src'].flatMap(sourceFiles).flatMap((file) =>
      [...readFileSync(file, 'utf8').matchAll(PERSONAL_EMAIL)]
        .map((m) => m[0])
        .filter((email) => !email.includes('***'))
        .map((email) => `${file}: ${email.slice(0, 3)}…`),
    );
    expect(found).toEqual([]);
  });

  it('admin pages no longer keep a KNOWN_ADMINS list', () => {
    for (const file of ['src/pages/admin/AdminMembers.tsx', 'src/pages/admin/AdminStaff.tsx']) {
      expect(readFileSync(file, 'utf8')).not.toContain('KNOWN_ADMINS');
    }
  });
});
