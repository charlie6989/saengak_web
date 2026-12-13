import { existsSync, readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';

// 2026-12-14：GitHub 範本與 CODEOWNERS 曾指向 8/23 移出公開 repo 的 docs（DEVELOPMENT_LAUNCH_HANDOFF.md、
// 00_DECISION_LOG.md）和不存在的 SECURITY.md。這裡確認它們引用的 repo 內檔案都還在。
const TEMPLATE_FILES = [
  '.github/ISSUE_TEMPLATE/config.yml',
  '.github/ISSUE_TEMPLATE/bug_report.yml',
  '.github/ISSUE_TEMPLATE/feature_request.yml',
  '.github/pull_request_template.md',
];

const REPO_PATH = /^(?:\.github|api|docs|scripts|src|supabase|tests|public)\/[\w./-]+$|^[\w.-]+\.(?:md|json|ts|mjs)$/;

function referencedPaths(text: string): string[] {
  const paths = new Set<string>();
  for (const match of text.matchAll(/github\.com\/charlie6989\/saengak_web\/(?:blob|tree)\/main\/([^\s)"'#]+)/g)) {
    paths.add(match[1]);
  }
  for (const match of text.matchAll(/`([^`\s]+)`/g)) {
    if (REPO_PATH.test(match[1])) paths.add(match[1]);
  }
  return [...paths];
}

describe('.github references', () => {
  it('issue and PR templates only point at files that exist on main', () => {
    const missing = TEMPLATE_FILES.flatMap((file) =>
      referencedPaths(readFileSync(file, 'utf8')).filter((path) => !existsSync(path)).map((path) => `${file} → ${path}`),
    );
    expect(missing).toEqual([]);
  });

  it('finds the references it is meant to check', () => {
    expect(referencedPaths(readFileSync('.github/ISSUE_TEMPLATE/config.yml', 'utf8'))).toContain('docs/PROJECT_STATUS.md');
    expect(referencedPaths(readFileSync('.github/pull_request_template.md', 'utf8'))).toContain('api/create-shopify-cart.ts');
  });

  it('CODEOWNERS only lists paths that exist', () => {
    const missing = readFileSync('.github/CODEOWNERS', 'utf8')
      .split('\n')
      .map((line) => line.trim().split(/\s+/)[0])
      .filter((pattern) => pattern && !pattern.startsWith('#') && !pattern.includes('*'))
      .map((pattern) => pattern.replace(/^\//, '').replace(/\/$/, ''))
      .filter((path) => !existsSync(path));
    expect(missing).toEqual([]);
  });
});
