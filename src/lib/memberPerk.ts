import { supabase } from './supabase';

/** 會員首單免運（在 CARE 尚無付款訂單的會員都能領，店主 2026-12-05 開放）。以旗標控制是否顯示。 */
export const LUCISSI_MEMBER_PERK_ENABLED = import.meta.env.VITE_PUBLIC_LUCISSI_MEMBER_PERK_ENABLED === 'true';

export interface MemberPerk {
  coupon_code: string;
  status: 'issued' | 'used' | 'expired';
  claimed_at?: string;
  expires_at?: string | null;
}

/** 代碼只顯示給載入它的那位會員；登出或換帳號後一律不顯示。 */
export function visibleMemberPerk(
  state: { ownerId: string; perk: MemberPerk } | null,
  currentUserId: string | null | undefined,
): MemberPerk | null {
  return state && currentUserId && state.ownerId === currentUserId ? state.perk : null;
}

export interface MemberPerkResult {
  success: boolean;
  perk?: MemberPerk;
  code?: string;
  message?: string;
}

/** 讀取自己已領取的代碼（RLS 只回傳本人的那筆）。 */
export async function fetchMyMemberPerk(): Promise<MemberPerk | null> {
  const { data, error } = await supabase
    .from('partner_member_perks')
    .select('coupon_code, status, claimed_at, expires_at')
    .in('status', ['issued', 'used', 'expired'])
    .maybeSingle();
  if (error) return null;
  return (data as MemberPerk | null) ?? null;
}

/** 會員在 CARE 是否已有訂單（首單免運不再顯示）；讀取失敗回傳 false，由結帳 API 再檢查一次。 */
export async function fetchHasMyOrders(userId: string): Promise<boolean> {
  const { data, error } = await supabase.from('orders').select('id').eq('user_id', userId).limit(1);
  return !error && Array.isArray(data) && data.length > 0;
}

export async function claimLucissiMemberPerk(): Promise<MemberPerkResult> {
  const { data: sessionData } = await supabase.auth.getSession();
  const token = sessionData.session?.access_token;
  if (!token) return { success: false, code: 'MEMBER_LOGIN_REQUIRED', message: '請先登入會員' };

  try {
    const response = await fetch('/api/promotions/lucissi-member-perk', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
    });
    const body = await response.json().catch(() => ({})) as MemberPerkResult;
    return { ...body, success: Boolean(body.success) };
  } catch {
    return { success: false, code: 'NETWORK_ERROR', message: '連線失敗，請稍後再試' };
  }
}
