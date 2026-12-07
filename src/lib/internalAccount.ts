/**
 * 我們自己的帳號不計入流量分析（2026-12-08 店主說「要排除我們測試帳號的資料」）。
 * - 自己的帳號：管理員（app_metadata.role = 'admin'），或 app_metadata.analytics_internal = true
 *   （測試帳號、公司與合作夥伴信箱，由 Supabase 在伺服器端設定；前端改不了 app_metadata）。
 * - 這類帳號登入後，把這個瀏覽器標記為內部流量（與 `?ga_internal=1` 同一個標記）：
 *   GA4 帶 traffic_type=internal 由後台篩選器排除，Vercel 與 PostHog 不收。登出後標記保留。
 * - 帳號名單不放在前端程式裡（公開程式庫），只讀登入後 JWT 的 app_metadata。
 */
import type { User } from '@supabase/supabase-js';
import { markInternalTraffic } from './analytics';
import { stopPosthogCapture } from './posthog';

export function isInternalAccount(user: Pick<User, 'app_metadata'> | null | undefined): boolean {
  const meta = user?.app_metadata;
  if (!meta) return false;
  return meta.role === 'admin' || meta.analytics_internal === true;
}

/** 登入狀態改變時呼叫。回傳是否把這個瀏覽器標記為內部流量。 */
export function excludeInternalAccountTraffic(
  user: Pick<User, 'app_metadata'> | null | undefined,
  mark: () => unknown = markInternalTraffic,
  stopPosthog: () => void = stopPosthogCapture,
): boolean {
  if (!isInternalAccount(user)) return false;
  try {
    mark();
    stopPosthog();
  } catch {
    // 分析工具不能影響登入
  }
  return true;
}
