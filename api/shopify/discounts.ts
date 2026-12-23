import { isMemberPerkCode, isMemberPerkTitle } from '../_lib/member-perk-code.js';
import { jsonResponse, isOriginAllowed } from '../_lib/security.js';
import { SHOPIFY_STORE_DOMAIN, SHOPIFY_ADMIN_API_VERSION } from '../_lib/shopify-config.js';
import { getSiteSetting } from '../_lib/supabase-admin.js';
import { handlePickupPointSearch } from '../_lib/pickup-points-handler.js';
import { handleReviewsRequest } from '../_lib/reviews-handler.js';
import { DEFAULT_FREE_SHIPPING_THRESHOLD, DEFAULT_SHIPPING_FEE } from '../../src/domain/shipping.js';
import { FIRST_ORDER_CODE, isFirstOrderCode, type FirstOrderOffer } from '../../src/domain/firstOrderOffer.js';
import {
  applyPromotionCopy,
  buildPromotionSubtitle,
  isPublicPromotionCode,
} from '../../src/domain/promotionPresentation.js';

interface ShopifyDiscountNode {
  id: string;
  metafieldImage?: {
    id?: string;
    value?: string;
    reference?: {
      image?: {
        url?: string;
        altText?: string;
      };
      url?: string;
    };
  };
  metafieldTag?: {
    value?: string;
  };
  metafieldSubtitle?: {
    value?: string;
  };
  codeDiscount?: {
    title?: string;
    status?: string;
    summary?: string;
    startsAt?: string;
    endsAt?: string;
    appliesOncePerCustomer?: boolean;
    usageLimit?: number | null;
    asyncUsageCount?: number;
    combinesWith?: {
      orderDiscounts?: boolean;
      productDiscounts?: boolean;
      shippingDiscounts?: boolean;
    };
    codes?: {
      nodes?: Array<{ code?: string }>;
    };
    customerGets?: {
      value?: {
        percentage?: number;
        discountAmount?: {
          amount?: string | number;
          currencyCode?: string;
        };
      };
    };
    minimumRequirement?: {
      greaterThanOrEqualToSubtotal?: {
        amount?: string | number;
      };
      greaterThanOrEqualToQuantity?: string | number;
    };
  };
}

interface ShopifyTokenResponse {
  access_token?: string;
  scope?: string;
  expires_in?: number;
  [key: string]: any;
}

interface ShopifyGraphQLResponse {
  data?: {
    codeDiscountNodes?: {
      nodes?: ShopifyDiscountNode[];
    };
    firstOrder?: ShopifyDiscountNode | null;
  };
  errors?: Array<{ message: string; [key: string]: any }>;
}

interface ShopifyGraphQLByCodeResponse {
  data?: {
    codeDiscountNodeByCode?: ShopifyDiscountNode | null;
  };
  errors?: Array<{ message: string; [key: string]: any }>;
}

export interface ShopifyPromotion {
  id: string;
  code: string;
  title: string;
  subtitle: string;
  description: string;
  category: 'welcome' | 'discount' | 'shipping' | 'member';
  discount_type: 'percentage' | 'fixed_amount' | 'free_shipping';
  discount_value: number;
  min_spend: number;
  min_quantity: number | null;
  starts_at: string;
  ends_at?: string;
  badge_text: string;
  image_url: string;
  is_active: boolean;
  applies_once_per_customer: boolean;
  usage_limit: number | null;
  async_usage_count: number;
  is_exhausted: boolean;
  combines_with: {
    order_discounts: boolean;
    product_discounts: boolean;
    shipping_discounts: boolean;
  };
}

const DEFAULT_IMAGE_MAP: Record<string, string> = {
  WELCOME100: 'https://images.unsplash.com/photo-1544816155-12df9643f363?auto=format&fit=crop&q=80&w=800',
  SAVE15: 'https://images.unsplash.com/photo-1522337360788-8b13dee7a37e?auto=format&fit=crop&q=80&w=800',
  FREESHIP: 'https://images.unsplash.com/photo-1556742049-0a67c5574f73?auto=format&fit=crop&q=80&w=800',
  SPECIAL30: 'https://images.unsplash.com/photo-1483985988355-763728e1935b?auto=format&fit=crop&q=80&w=800',
};

const DEFAULT_FALLBACK_IMAGE = 'https://images.unsplash.com/photo-1522337360788-8b13dee7a37e?auto=format&fit=crop&q=80&w=800';

// DiscountCodeBasic / DiscountCodeFreeShipping 共用欄位選取。
// 被「批次查詢全部折扣」(codeDiscountNodes) 與「以代碼查詢單一折扣」(codeDiscountNodeByCode)
// 兩處 GraphQL query 共用，避免重複維護兩份幾乎一樣的欄位選取。
const CODE_DISCOUNT_FIELDS = `
  ... on DiscountCodeBasic {
    title
    status
    summary
    startsAt
    endsAt
    appliesOncePerCustomer
    usageLimit
    asyncUsageCount
    combinesWith {
      orderDiscounts
      productDiscounts
      shippingDiscounts
    }
    codes(first: 5) { nodes { code } }
    customerGets {
      value {
        ... on DiscountPercentage { percentage }
        ... on DiscountAmount { amount { amount currencyCode } }
      }
    }
    minimumRequirement {
      ... on DiscountMinimumSubtotal {
        greaterThanOrEqualToSubtotal { amount }
      }
      ... on DiscountMinimumQuantity {
        greaterThanOrEqualToQuantity
      }
    }
  }
  ... on DiscountCodeFreeShipping {
    title
    status
    summary
    startsAt
    endsAt
    appliesOncePerCustomer
    usageLimit
    asyncUsageCount
    combinesWith {
      orderDiscounts
      productDiscounts
      shippingDiscounts
    }
    codes(first: 5) { nodes { code } }
    minimumRequirement {
      ... on DiscountMinimumSubtotal {
        greaterThanOrEqualToSubtotal { amount }
      }
      ... on DiscountMinimumQuantity {
        greaterThanOrEqualToQuantity
      }
    }
  }
`;

// 記憶體快取 Shopify Admin Access Token，避免每次請求都重新以 Client Credentials 換發
// (增加延遲並消耗 Shopify API 配額)。快取存活時間依 expires_in 扣除 60 秒安全緩衝。
let cachedAdminToken: { token: string; expiresAt: number } | null = null;

export async function getShopifyAdminAccessToken(
  domain: string,
  clientId: string,
  clientSecret: string,
): Promise<string | undefined> {
  const now = Date.now();
  if (cachedAdminToken && cachedAdminToken.expiresAt > now) {
    return cachedAdminToken.token;
  }

  // 取得 Shopify Client Credentials Access Token
  const tokenRes = await fetch(`https://${domain}/admin/oauth/access_token`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      client_id: clientId,
      client_secret: clientSecret,
      grant_type: 'client_credentials',
    }),
  });

  const tokenData = (await tokenRes.json().catch(() => ({}))) as ShopifyTokenResponse;
  if (!tokenData.access_token) {
    console.warn('無法取得 Shopify Admin Token，回傳錯誤:', tokenData);
    return undefined;
  }

  const expiresInSeconds = typeof tokenData.expires_in === 'number' && tokenData.expires_in > 0
    ? tokenData.expires_in
    : 1500;
  cachedAdminToken = {
    token: tokenData.access_token,
    expiresAt: now + (expiresInSeconds - 60) * 1000,
  };

  return tokenData.access_token;
}

/**
 * 將單一 Shopify codeDiscountNode 轉換為前台用的 Promotion 物件。
 * 純函式：不打網路、不依賴 Request/Response，可單獨單元測試。
 * 若查無折扣代碼 (code) 則回傳 undefined。
 */
export function mapDiscountNodeToPromotion(n: ShopifyDiscountNode): ShopifyPromotion | undefined {
  const cd = n.codeDiscount!;
  const code = cd.codes?.nodes?.[0]?.code || '';
  if (!code) return undefined;

  const title = cd.title || code;
  const subtotal = Number(cd.minimumRequirement?.greaterThanOrEqualToSubtotal?.amount || 0);

  let discountType: 'percentage' | 'fixed_amount' | 'free_shipping' = 'fixed_amount';
  let discountValue = 0;
  let badgeText = '';
  let category: 'welcome' | 'discount' | 'shipping' | 'member' = 'discount';

  const getsValue = cd.customerGets?.value as any;
  if (getsValue?.percentage !== undefined) {
    discountType = 'percentage';
    discountValue = Math.round(Number(getsValue.percentage) * 100);
    badgeText = `${discountValue}% OFF`;
  } else if (getsValue?.amount !== undefined) {
    discountType = 'fixed_amount';
    const rawAmt = typeof getsValue.amount === 'object' && getsValue.amount !== null
      ? getsValue.amount.amount
      : getsValue.amount;
    discountValue = Math.round(Number(rawAmt || 0));
    badgeText = `NT$ ${discountValue}`;
  } else if (getsValue?.discountAmount?.amount !== undefined) {
    discountType = 'fixed_amount';
    discountValue = Math.round(Number(getsValue.discountAmount.amount));
    badgeText = `NT$ ${discountValue}`;
  } else {
    discountType = 'free_shipping';
    discountValue = 0;
    badgeText = subtotal > 0 ? '滿額免運' : '全館免運';
  }

  const upperCode = code.toUpperCase();
  if (upperCode.includes('WELCOME') || title.includes('新會員') || title.includes('見面禮')) {
    category = 'welcome';
    badgeText = badgeText || '新客專享';
  } else if (discountType === 'free_shipping' || upperCode.includes('SHIP')) {
    category = 'shipping';
    badgeText = subtotal > 0 ? '滿額免運' : '全館免運';
  } else if (upperCode.includes('SPECIAL') || upperCode.includes('MEMBER') || title.includes('會員')) {
    category = 'member';
    badgeText = badgeText || '會員專屬';
  } else {
    category = 'discount';
  }

  // 後台自訂元欄位優先讀取
  const uploadedImageUrl = n.metafieldImage?.reference?.image?.url || n.metafieldImage?.reference?.url;
  const imageUrl = uploadedImageUrl || DEFAULT_IMAGE_MAP[upperCode] || DEFAULT_FALLBACK_IMAGE;

  const customBadge = n.metafieldTag?.value?.trim();
  if (customBadge) {
    badgeText = customBadge;
  }

  const customSubtitle = n.metafieldSubtitle?.value?.trim();
  const minQuantity = cd.minimumRequirement?.greaterThanOrEqualToQuantity
    ? Number(cd.minimumRequirement.greaterThanOrEqualToQuantity)
    : null;

  // 不使用 Shopify 的 summary：它固定是英文（如 "$100.00 off entire order"），改由實際條件產生中文副標
  const subtitle = customSubtitle || buildPromotionSubtitle({
    discount_type: discountType,
    discount_value: discountValue,
    min_spend: subtotal,
    min_quantity: minQuantity,
  });

  // 使用量限制 1：每位顧客限用一次 (appliesOncePerCustomer)
  // 勾選為 true (每人限用一次)；未勾選為 false (不限每人使用次數)
  const appliesOnce = cd.appliesOncePerCustomer === true;

  // 使用量限制 2：限制每個代碼的總使用次數上限 (usageLimit)
  // 勾選並填入數字為 number；未勾選為 null (不限總使用次數)
  const usageLimit = typeof cd.usageLimit === 'number' ? cd.usageLimit : null;
  const asyncUsageCount = typeof cd.asyncUsageCount === 'number' ? cd.asyncUsageCount : 0;
  const isExhausted = usageLimit !== null && asyncUsageCount >= usageLimit;

  // 組合 (Combinations)：是否可與其他折扣併用
  const combinesWith = {
    order_discounts: Boolean(cd.combinesWith?.orderDiscounts),
    product_discounts: Boolean(cd.combinesWith?.productDiscounts),
    shipping_discounts: Boolean(cd.combinesWith?.shippingDiscounts),
  };

  // 動態組裝說明文字，絕不寫死
  const ruleDetails: string[] = [];
  if (subtotal > 0) {
    ruleDetails.push(`最低消費 NT$ ${subtotal.toLocaleString()}`);
  } else if (minQuantity && minQuantity > 0) {
    ruleDetails.push(`最低購買滿 ${minQuantity} 件`);
  } else {
    ruleDetails.push('全館無門檻');
  }

  if (appliesOnce) {
    ruleDetails.push('每位顧客限用一次');
  } else {
    ruleDetails.push('不限每人使用次數');
  }

  if (usageLimit !== null) {
    ruleDetails.push(`全店總限量 ${usageLimit.toLocaleString()} 組`);
  }

  if (isExhausted) {
    ruleDetails.push('已全數兌換完畢');
  }

  const canCombineAny = combinesWith.order_discounts || combinesWith.product_discounts || combinesWith.shipping_discounts;
  if (!canCombineAny) {
    ruleDetails.push('不可與其他折扣併用');
  } else {
    const comboNames: string[] = [];
    if (combinesWith.product_discounts) comboNames.push('商品折扣');
    if (combinesWith.order_discounts) comboNames.push('訂單折扣');
    if (combinesWith.shipping_discounts) comboNames.push('運費優惠');
    ruleDetails.push(`可與${comboNames.join('、')}併用`);
  }

  const description = `結帳時直接折抵。${ruleDetails.join(' • ')}。`;

  return applyPromotionCopy({
    id: n.id,
    code,
    title,
    subtitle,
    description,
    category,
    discount_type: discountType,
    discount_value: discountValue,
    min_spend: subtotal,
    min_quantity: minQuantity,
    starts_at: cd.startsAt || new Date().toISOString(),
    ends_at: cd.endsAt || undefined,
    badge_text: badgeText,
    image_url: imageUrl,
    is_active: true,
    applies_once_per_customer: appliesOnce,
    usage_limit: usageLimit,
    async_usage_count: asyncUsageCount,
    is_exhausted: isExhausted,
    combines_with: combinesWith,
  });
}

/**
 * 以單一折扣代碼向 Shopify Admin API 查詢權威資料並轉換為 Promotion。
 * 自包含、不依賴任何 Request/Response 物件，供其他 API (例如會員領券) import 使用。
 * 查無代碼、代碼非 ACTIVE、憑證未設定或換 token 失敗時一律回傳 undefined，不會 throw。
 */
/** LUCISSI 會員首單免運的個人折扣：依名稱或代碼辨識，不出現在公開列表、不能經一般領券流程歸戶。 */
export function isMemberPerkDiscountNode(n: ShopifyDiscountNode): boolean {
  const cd = n.codeDiscount;
  if (!cd) return false;
  return isMemberPerkTitle(cd.title) || (cd.codes?.nodes ?? []).some((node) => isMemberPerkCode(node.code));
}

/**
 * 首單免運是否開放：只看 Shopify 上代碼為 FIRST_ORDER_CODE、狀態 ACTIVE 的免運折扣。
 * 不是免運折扣（有 customerGets）、以件數為門檻、或已達使用上限時視為未開放，避免網站宣傳用不了的優惠。
 */
export function readFirstOrderOffer(node: ShopifyDiscountNode | null | undefined): FirstOrderOffer | null {
  const cd = node?.codeDiscount;
  if (!cd || !(cd.codes?.nodes ?? []).some((item) => isFirstOrderCode(item.code)) || cd.status !== 'ACTIVE' || cd.customerGets || cd.minimumRequirement?.greaterThanOrEqualToQuantity) return null;
  if (typeof cd.usageLimit === 'number' && (cd.asyncUsageCount ?? 0) >= cd.usageLimit) return null;
  const minSpend = Number(cd.minimumRequirement?.greaterThanOrEqualToSubtotal?.amount ?? 0);
  return Number.isFinite(minSpend) ? { code: FIRST_ORDER_CODE, minSpend } : null;
}

export async function fetchShopifyPromotionByCode(code: string): Promise<ShopifyPromotion | undefined> {
  const normalizedCode = code.trim().toUpperCase();
  if (!normalizedCode || isMemberPerkCode(normalizedCode) || !isPublicPromotionCode(normalizedCode)) return undefined;

  const domain = SHOPIFY_STORE_DOMAIN || 'gh2xgs-zf.myshopify.com';
  const clientId = process.env.SHOPIFY_APP_CLIENT_ID;
  const clientSecret = process.env.SHOPIFY_APP_CLIENT_SECRET;

  if (!clientId || !clientSecret) {
    console.warn('SHOPIFY_APP_CLIENT_ID 或 SHOPIFY_APP_CLIENT_SECRET 未設定');
    return undefined;
  }

  try {
    const accessToken = await getShopifyAdminAccessToken(domain, clientId, clientSecret);
    if (!accessToken) {
      return undefined;
    }

    const query = `
      query GetShopifyDiscountByCode($code: String!) {
        codeDiscountNodeByCode(code: $code) {
          id
          metafieldImage: metafield(namespace: "custom", key: "promo_image") {
            id
            value
            reference {
              ... on MediaImage {
                id
                image {
                  url
                  altText
                }
              }
              ... on GenericFile {
                id
                url
              }
            }
          }
          metafieldTag: metafield(namespace: "custom", key: "tag_label") {
            value
          }
          metafieldSubtitle: metafield(namespace: "custom", key: "subtitle") {
            value
          }
          codeDiscount {
            ${CODE_DISCOUNT_FIELDS}
          }
        }
      }
    `;

    const shopifyRes = await fetch(`https://${domain}/admin/api/${SHOPIFY_ADMIN_API_VERSION}/graphql.json`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'X-Shopify-Access-Token': accessToken,
      },
      body: JSON.stringify({ query, variables: { code: normalizedCode } }),
    });

    const shopifyData = (await shopifyRes.json().catch(() => ({}))) as ShopifyGraphQLByCodeResponse;
    const node = shopifyData?.data?.codeDiscountNodeByCode;
    if (!node || node.codeDiscount?.status !== 'ACTIVE' || isMemberPerkDiscountNode(node)) {
      return undefined;
    }

    return mapDiscountNodeToPromotion(node);
  } catch (err) {
    console.error('Fetch shopify discount by code failed:', err);
    return undefined;
  }
}

export async function GET(request: Request): Promise<Response> {
  const requestOrigin = request.headers.get('Origin');
  if (!isOriginAllowed(requestOrigin, request)) {
    return new Response('Origin not allowed', { status: 403 });
  }

  const corsHeaders = {
    'Access-Control-Allow-Origin': requestOrigin || '*',
    'Access-Control-Allow-Methods': 'GET, OPTIONS',
    'Access-Control-Allow-Headers': 'Content-Type',
  };

  // 超商取貨門市搜尋共用此函式（Vercel Hobby 函式數量已滿），由 vercel.json 將 /api/pickup-points 改寫至此。
  if (new URL(request.url).searchParams.get('resource') === 'pickup-points') {
    return handlePickupPointSearch(request, corsHeaders);
  }

  try {
    const domain = SHOPIFY_STORE_DOMAIN || 'gh2xgs-zf.myshopify.com';
    const clientId = process.env.SHOPIFY_APP_CLIENT_ID;
    const clientSecret = process.env.SHOPIFY_APP_CLIENT_SECRET;

    if (!clientId || !clientSecret) {
      console.warn('SHOPIFY_APP_CLIENT_ID 或 SHOPIFY_APP_CLIENT_SECRET 未設定');
      return jsonResponse({ error: 'Shopify credentials not configured' }, { status: 500, headers: corsHeaders });
    }

    const accessToken = await getShopifyAdminAccessToken(domain, clientId, clientSecret);
    if (!accessToken) {
      return jsonResponse({ error: 'Shopify authentication failed' }, { status: 502, headers: corsHeaders });
    }

    // 首單免運直接以代碼查詢：會員個人代碼每人一筆，會把它擠出前 50 筆
    const query = `
      query GetShopifyDiscounts {
        firstOrder: codeDiscountNodeByCode(code: "${FIRST_ORDER_CODE}") {
          id
          codeDiscount {
            ${CODE_DISCOUNT_FIELDS}
          }
        }
        codeDiscountNodes(first: 50) {
          nodes {
            id
            metafieldImage: metafield(namespace: "custom", key: "promo_image") {
              id
              value
              reference {
                ... on MediaImage {
                  id
                  image {
                    url
                    altText
                  }
                }
                ... on GenericFile {
                  id
                  url
                }
              }
            }
            metafieldTag: metafield(namespace: "custom", key: "tag_label") {
              value
            }
            metafieldSubtitle: metafield(namespace: "custom", key: "subtitle") {
              value
            }
            codeDiscount {
              ${CODE_DISCOUNT_FIELDS}
            }
          }
        }
      }
    `;

    const shopifyRes = await fetch(`https://${domain}/admin/api/${SHOPIFY_ADMIN_API_VERSION}/graphql.json`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'X-Shopify-Access-Token': accessToken,
      },
      body: JSON.stringify({ query }),
    });

    const shopifyData = (await shopifyRes.json().catch(() => ({}))) as ShopifyGraphQLResponse;
    const nodes: ShopifyDiscountNode[] = shopifyData?.data?.codeDiscountNodes?.nodes || [];

    const promotions = nodes
      .filter((n) => n.codeDiscount?.status === 'ACTIVE' && !isMemberPerkDiscountNode(n))
      .map(mapDiscountNodeToPromotion)
      .filter((p): p is NonNullable<typeof p> => Boolean(p) && isPublicPromotionCode(p?.code));

    const [freeShippingThresholdSetting, defaultShippingFeeSetting] = await Promise.all([
      getSiteSetting<number>('free_shipping_threshold'),
      getSiteSetting<number>('default_shipping_fee'),
    ]);
    const siteSettings = {
      freeShippingThreshold: typeof freeShippingThresholdSetting === 'number' ? freeShippingThresholdSetting : DEFAULT_FREE_SHIPPING_THRESHOLD,
      defaultShippingFee: typeof defaultShippingFeeSetting === 'number' ? defaultShippingFeeSetting : DEFAULT_SHIPPING_FEE,
    };

    return jsonResponse(
      {
        promotions,
        total: promotions.length,
        source: 'shopify_admin_api',
        store: domain,
        siteSettings,
        firstOrderOffer: readFirstOrderOffer(shopifyData?.data?.firstOrder),
      },
      { status: 200, headers: corsHeaders },
    );
  } catch (err: any) {
    console.error('Fetch shopify discounts failed:', err);
    return jsonResponse({ error: err?.message || 'Failed to fetch discounts' }, { status: 500, headers: corsHeaders });
  }
}

export async function OPTIONS(request: Request): Promise<Response> {
  const requestOrigin = request.headers.get('Origin');
  if (!isOriginAllowed(requestOrigin, request)) {
    return new Response('Origin not allowed', { status: 403 });
  }

  return new Response(null, {
    status: 204,
    headers: {
      'Access-Control-Allow-Origin': requestOrigin || '*',
      'Access-Control-Allow-Methods': 'GET, OPTIONS',
      'Access-Control-Allow-Headers': 'Content-Type',
    },
  });
}

/**
 * 「買過就能留評價」API 共用此函式（Vercel Hobby 函式數量已滿），由 vercel.json 將 /api/reviews 改寫至此。
 * 只接受 POST（與預檢 OPTIONS），見 api/_lib/reviews-handler.ts。
 */
export async function REVIEWS(request: Request): Promise<Response> {
  const requestOrigin = request.headers.get('Origin');
  if (!isOriginAllowed(requestOrigin, request)) {
    return new Response('Origin not allowed', { status: 403 });
  }
  const corsHeaders = {
    'Access-Control-Allow-Origin': requestOrigin || '*',
    'Access-Control-Allow-Methods': 'POST, OPTIONS',
    'Access-Control-Allow-Headers': 'Content-Type, Authorization',
  };
  if (request.method === 'OPTIONS') return new Response(null, { status: 204, headers: corsHeaders });
  return handleReviewsRequest(request, corsHeaders);
}

export default {
  fetch: (req: Request) => {
    if (new URL(req.url).searchParams.get('resource') === 'reviews') return REVIEWS(req);
    return req.method === 'OPTIONS' ? OPTIONS(req) : GET(req);
  },
};
