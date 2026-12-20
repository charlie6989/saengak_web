import { adminGraphql } from './member-perk.js';

const LOOKUP_TIMEOUT_MS = 4000;

/**
 * 首單免運的「首單」判斷：這個 Email 在 CARE 的 Shopify 商店是否已有訂單（含訪客與會員訂單）。
 * 查詢失敗或逾時回傳 false（放行）：折扣本身仍設「每位顧客限用一次」，最多多免一次運費，不該擋住結帳。
 * 只能在訪客通過 Turnstile、或會員登入驗證後呼叫，避免被拿來大量探測 Email。
 */
export async function emailHasPriorOrder(email: string | null | undefined): Promise<boolean> {
  const emailAddress = (email ?? '').trim().toLowerCase();
  if (!emailAddress) return false;
  let timer: ReturnType<typeof setTimeout> | undefined;
  try {
    const result = await Promise.race([
      adminGraphql<{ customerByIdentifier?: { numberOfOrders?: string | number } | null }>(
        `query FirstOrderCheck($identifier: CustomerIdentifierInput!) { customerByIdentifier(identifier: $identifier) { numberOfOrders } }`,
        { identifier: { emailAddress } },
      ),
      new Promise<undefined>((resolve) => { timer = setTimeout(() => resolve(undefined), LOOKUP_TIMEOUT_MS); }),
    ]);
    if (!result) {
      console.warn('首單資格查詢未完成，改由 Shopify 的每人一次限制把關');
      return false;
    }
    return Number(result.customerByIdentifier?.numberOfOrders ?? 0) > 0;
  } catch {
    console.warn('首單資格查詢失敗，改由 Shopify 的每人一次限制把關');
    return false;
  } finally {
    clearTimeout(timer);
  }
}
