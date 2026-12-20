import {
  isOriginAllowed,
  jsonResponse,
  getClientIp,
} from './_lib/security.js';
import { randomUUID } from 'node:crypto';
import { getSupabaseAdminClient, getSiteSetting } from './_lib/supabase-admin.js';
import {
  SHOPIFY_STORE_DOMAIN,
  SHOPIFY_STOREFRONT_PUBLIC_TOKEN,
  SHOPIFY_API_VERSION,
} from './_lib/shopify-config.js';
import { isValidTaiwanTaxId, type InvoicePreference } from '../src/domain/invoice.js';
import { parseTaiwanAddress, toShopifyMailingAddress } from '../src/lib/taiwanDistricts.js';
import {
  getTurnstileSecretKey,
  parseTurnstileToken,
  TURNSTILE_GUEST_CHECKOUT_ACTION,
  verifyTurnstileToken,
} from './_lib/turnstile.js';
import { createClient, type User } from '@supabase/supabase-js';
import {
  formatPickupAddressLine,
  formatPickupCompanyLine,
  isPickupCarrier,
  isValidPickupCode,
} from '../src/domain/pickupPoints.js';
import { findShipAnyPickupPoint, type ShipAnyPickupPoint } from './_lib/shipany-pickup-points.js';
import { emailHasPriorOrder } from './_lib/first-order.js';
import { isFirstOrderCode } from '../src/domain/firstOrderOffer.js';
import { emailPurchaseBlocked, PURCHASE_BLOCKED_MESSAGE } from './_lib/purchase-block.js';
import {
  chooseDeliveryOption,
  homeMethodLabel,
  isHomeMethodId,
  pickupMethodLabel,
  type DeliveryOptionLike,
  type HomeMethodId,
} from '../src/domain/shippingMethods.js';
import { isStorePickupEnabled, pickupPointDepsFromEnvironment } from './_lib/pickup-points-handler.js';

const emailPattern = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const mobileBarcodePattern = /^\/[0-9A-Z+\-.]{7}$/;
const donationCodePattern = /^\d{3,7}$/;

const text = (value: unknown, maximum: number): string | undefined => {
  if (typeof value !== 'string') return undefined;
  const normalized = value.trim();
  return normalized.length <= maximum ? normalized : undefined;
};

function parseInvoicePreference(value: unknown): InvoicePreference | undefined {
  if (!value || typeof value !== 'object' || Array.isArray(value)) return undefined;
  const raw = value as Record<string, unknown>;
  const rawEmail = raw.notificationEmail !== undefined ? raw.notificationEmail : '';
  const notificationEmail = text(rawEmail, 254);
  if (notificationEmail === undefined || (notificationEmail && !emailPattern.test(notificationEmail))) {
    return undefined;
  }

  if (raw.kind === 'company') {
    const taxId = text(raw.taxId, 8);
    const buyerName = text(raw.buyerName, 60);
    if (!taxId || !buyerName || !isValidTaiwanTaxId(taxId)) return undefined;
    return { kind: 'company', notificationEmail, taxId, buyerName };
  }

  if (raw.kind !== 'personal') return undefined;
  const carrierValue = String(raw.carrier || 'none');
  if (!['none', 'mobile', 'amego-email', 'donation'].includes(carrierValue)) return undefined;
  const carrier = carrierValue as 'none' | 'mobile' | 'amego-email' | 'donation';
  const rawCarrierId = raw.carrierId !== undefined ? raw.carrierId : '';
  const carrierId = text(rawCarrierId, 254);
  if (carrierId === undefined) return undefined;
  if (carrier === 'mobile' && !mobileBarcodePattern.test(carrierId.toUpperCase())) return undefined;
  if (carrier === 'amego-email' && !emailPattern.test(carrierId)) return undefined;
  if (carrier === 'donation' && !donationCodePattern.test(carrierId)) return undefined;
  if (carrier === 'none' && carrierId) return undefined;
  return {
    kind: 'personal',
    notificationEmail,
    carrier,
    carrierId: carrier === 'mobile' ? carrierId.toUpperCase() : carrierId,
  };
}

interface CheckoutLine {
  merchandiseId: string;
  quantity: number;
}

interface CreateCartRequestBody {
  lines?: unknown;
  invoicePreference?: unknown;
  discountCodes?: unknown;
  guestEmail?: unknown;
  turnstileToken?: unknown;
  /** 超商取貨：只收超商與門市代碼，名稱與地址一律以伺服器的門市清單為準。 */
  pickupPoint?: unknown;
  /** 宅配：standard（黑貓宅配）或 sf-home（順豐宅配）；用來預選結帳頁運費。 */
  homeMethod?: unknown;
}

const CART_DELIVERY_QUERY = `query CartDelivery($id: ID!) {
  cart(id: $id) { deliveryGroups(first: 5) { nodes { id deliveryOptions { handle title estimatedCost { amount } } } } }
}`;

const CART_SELECT_DELIVERY_MUTATION = `mutation CartSelectDelivery($cartId: ID!, $selected: [CartSelectedDeliveryOptionInput!]!) {
  cartSelectedDeliveryOptionsUpdate(cartId: $cartId, selectedDeliveryOptions: $selected) { userErrors { field message } }
}`;

/**
 * 結帳頁預設選最便宜的運費（超商 NT$69 低於宅配），因此建立購物車後依顧客在購物車的選擇預選運費
 * （比照 LUCISSI api/shopify-cart.ts）。盡力而為：Shopify 沒回應或沒有對應運費時沿用結帳頁預設。
 */
export async function preselectDeliveryOption(
  post: (query: string, variables: Record<string, unknown>) => Promise<any>,
  cartId: string,
  choice: { pickupLabel?: string; homeLabel?: string },
): Promise<boolean> {
  try {
    const delivery = await post(CART_DELIVERY_QUERY, { id: cartId });
    const groups = (delivery?.data?.cart?.deliveryGroups?.nodes ?? []) as Array<{ id: string; deliveryOptions?: DeliveryOptionLike[] }>;
    const selected = groups
      .map((group) => ({
        deliveryGroupId: group.id,
        deliveryOptionHandle: chooseDeliveryOption(group.deliveryOptions ?? [], choice.pickupLabel, choice.homeLabel),
      }))
      .filter((item): item is { deliveryGroupId: string; deliveryOptionHandle: string } => Boolean(item.deliveryGroupId && item.deliveryOptionHandle));
    if (selected.length === 0) return false;
    const result = await post(CART_SELECT_DELIVERY_MUTATION, { cartId, selected });
    const errors = result?.data?.cartSelectedDeliveryOptionsUpdate?.userErrors;
    return !result?.errors?.length && !(Array.isArray(errors) && errors.length);
  } catch {
    return false;
  }
}

function parseDiscountCodes(value: unknown): string[] | undefined {
  if (!Array.isArray(value)) return undefined;
  const codes = value
    .filter((v): v is string => typeof v === 'string')
    .map((s) => s.trim())
    .filter((s) => s.length > 0 && s.length <= 50);
  return codes.length > 0 ? codes.slice(0, 5) : undefined;
}

export function findInapplicableDiscountCodes(
  requestedCodes: string[] | undefined,
  returnedDiscountCodes: Array<{ code?: string; applicable?: boolean }> | undefined,
): string[] {
  if (!requestedCodes || requestedCodes.length === 0) return [];
  const applicableCodes = new Set(
    (returnedDiscountCodes ?? [])
      .filter((entry) => entry?.applicable === true)
      .map((entry) => (entry.code ?? '').toUpperCase()),
  );
  return requestedCodes.filter((code) => !applicableCodes.has(code.toUpperCase()));
}

interface ShopifyCartCreateResponse {
  errors?: Array<{ message?: string }>;
  data?: {
    cartCreate?: {
      cart?: {
        id?: string;
        checkoutUrl?: string;
        totalQuantity?: number;
        discountCodes?: Array<{ code?: string; applicable?: boolean }>;
      };
      userErrors?: unknown[];
      warnings?: unknown[];
    };
  };
}

const isCheckoutLine = (value: unknown): value is CheckoutLine => {
  if (!value || typeof value !== 'object') return false;
  const line = value as Partial<CheckoutLine>;
  return (
    typeof line.merchandiseId === 'string' &&
    line.merchandiseId.startsWith('gid://shopify/ProductVariant/') &&
    Number.isInteger(line.quantity) &&
    Number(line.quantity) >= 1 &&
    Number(line.quantity) <= 99
  );
};

async function authenticateMember(authorization: string): Promise<User | Response> {
  const bearerMatch = /^Bearer\s+(\S+)$/i.exec(authorization);
  if (!bearerMatch) {
    return jsonResponse({
      error: 'Invalid Authorization header',
      code: 'MEMBER_SESSION_INVALID',
    }, { status: 401 });
  }

  const supabaseUrl = process.env.SUPABASE_URL || process.env.VITE_PUBLIC_SUPABASE_URL;
  const publicKey = process.env.SUPABASE_PUBLISHABLE_KEY ||
    process.env.VITE_PUBLIC_SUPABASE_PUBLISHABLE_KEY ||
    process.env.SUPABASE_ANON_KEY ||
    process.env.VITE_PUBLIC_SUPABASE_ANON_KEY;
  if (!supabaseUrl || !publicKey) {
    return jsonResponse({
      error: 'Membership authentication is unavailable',
      code: 'MEMBERSHIP_AUTH_UNAVAILABLE',
    }, { status: 503 });
  }

  const authClient = createClient(supabaseUrl, publicKey, {
    auth: { persistSession: false, autoRefreshToken: false },
  });
  const { data, error } = await authClient.auth.getUser(bearerMatch[1]);
  if (error || !data.user) {
    return jsonResponse({
      error: 'Invalid or expired member session',
      code: 'MEMBER_SESSION_INVALID',
    }, { status: 401 });
  }
  return data.user;
}

function withCors(response: Response, corsHeaders: Record<string, string>): Response {
  for (const [key, value] of Object.entries(corsHeaders)) response.headers.set(key, value);
  return response;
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
      'Access-Control-Allow-Methods': 'POST, OPTIONS',
      'Access-Control-Allow-Headers': 'Content-Type, Authorization',
      'Access-Control-Max-Age': '86400',
    },
  });
}

export async function POST(request: Request): Promise<Response> {
  const requestOrigin = request.headers.get('Origin');
  if (!isOriginAllowed(requestOrigin, request)) {
    return new Response('Origin not allowed', { status: 403 });
  }

  const corsHeaders = {
    'Access-Control-Allow-Origin': requestOrigin || '*',
  };

  try {
    // 檢查全站維護模式 (對齊 00_DECISION_LOG §3.3)
    const maintenanceMode = await getSiteSetting<boolean>('maintenance_mode');
    if (maintenanceMode === true || process.env.MAINTENANCE_MODE === 'true') {
      return jsonResponse({
        error: '全站維護中，暫停受理購物車結帳',
        code: 'MAINTENANCE_MODE_ACTIVE',
      }, { status: 503, headers: corsHeaders });
    }

    // 有 Authorization 一律走會員流程；無效 session 不降級為訪客（會員以為有優惠卻沒有）。
    // 沒有 Authorization 時，只有 site_settings.guest_checkout_enabled 為 true 才走訪客流程。
    const authorization = request.headers.get('Authorization');
    let member: User | null = null;
    if (!authorization) {
      const guestCheckoutEnabled = await getSiteSetting<boolean>('guest_checkout_enabled');
      if (guestCheckoutEnabled !== true) {
        return jsonResponse({
          error: 'Sign in before checkout',
          code: 'MEMBER_LOGIN_REQUIRED',
        }, { status: 401, headers: corsHeaders });
      }
      if (!getTurnstileSecretKey()) {
        return jsonResponse({
          error: 'Guest checkout verification is unavailable',
          code: 'TURNSTILE_UNAVAILABLE',
        }, { status: 503, headers: corsHeaders });
      }
    } else {
      const authResult = await authenticateMember(authorization);
      if (authResult instanceof Response) return withCors(authResult, corsHeaders);
      member = authResult;
    }
    const isGuest = member === null;

    const body = await request.json().catch(() => null) as CreateCartRequestBody | null;
    const invoicePreference = parseInvoicePreference(body?.invoicePreference ?? {
      kind: 'personal',
      notificationEmail: '',
      carrier: 'none',
      carrierId: '',
    });
    const discountCodes = parseDiscountCodes(body?.discountCodes);
    const guestEmail = text(body?.guestEmail, 254);
    const turnstileToken = parseTurnstileToken(body?.turnstileToken);

    if (
      !body ||
      !Array.isArray(body.lines) ||
      body.lines.length === 0 ||
      body.lines.length > 50 ||
      !body.lines.every(isCheckoutLine) ||
      !invoicePreference
    ) {
      return jsonResponse({
        error: 'Invalid checkout input',
        details: 'Provide valid cart lines and invoice preferences',
      }, { status: 400, headers: corsHeaders });
    }

    if (isGuest) {
      // 訪客只能使用首單免運（店主 2026-12-20）；其他代碼都是會員優惠。
      if (discountCodes?.some((code) => !isFirstOrderCode(code))) {
        return jsonResponse({
          error: 'Sign in to use member discounts',
          code: 'GUEST_DISCOUNT_REQUIRES_LOGIN',
        }, { status: 400, headers: corsHeaders });
      }
      if (!guestEmail || !emailPattern.test(guestEmail)) {
        return jsonResponse({
          error: 'Provide a valid email for guest checkout',
          code: 'GUEST_EMAIL_REQUIRED',
        }, { status: 400, headers: corsHeaders });
      }
      if (!turnstileToken) {
        return jsonResponse({
          error: 'Complete the verification challenge',
          code: 'TURNSTILE_TOKEN_REQUIRED',
        }, { status: 400, headers: corsHeaders });
      }
    }

    // 超商取貨：開關開啟且門市代碼存在於 ShipAny 門市清單才接受，避免寫入偽造或已關閉的門市。
    let pickupPoint: ShipAnyPickupPoint | undefined;
    if (body.pickupPoint !== undefined && body.pickupPoint !== null) {
      const requested = body.pickupPoint as { carrier?: unknown; code?: unknown };
      if (typeof requested !== 'object' || !isPickupCarrier(requested.carrier) || !isValidPickupCode(requested.code)) {
        return jsonResponse({
          error: 'Choose a valid pickup store',
          code: 'PICKUP_POINT_INVALID',
        }, { status: 400, headers: corsHeaders });
      }
      if (!(await isStorePickupEnabled())) {
        return jsonResponse({
          error: 'Store pickup is not available',
          code: 'STORE_PICKUP_DISABLED',
        }, { status: 400, headers: corsHeaders });
      }
      const pickupUnavailable = () => jsonResponse({
        error: 'Store list is unavailable',
        code: 'PICKUP_POINTS_UNAVAILABLE',
      }, { status: 503, headers: corsHeaders });
      const pickupDeps = pickupPointDepsFromEnvironment();
      if (!pickupDeps) return pickupUnavailable();
      try {
        pickupPoint = await findShipAnyPickupPoint(pickupDeps, requested.carrier, requested.code);
      } catch (pickupError) {
        console.error('結帳時門市清單讀取失敗:', pickupError instanceof Error ? pickupError.message : 'unknown');
        return pickupUnavailable();
      }
      if (!pickupPoint) {
        return jsonResponse({
          error: 'Choose a valid pickup store',
          code: 'PICKUP_POINT_INVALID',
        }, { status: 400, headers: corsHeaders });
      }
    }

    const homeMethod: HomeMethodId | undefined = !pickupPoint && isHomeMethodId(body.homeMethod) ? body.homeMethod : undefined;

    const hasSensitiveInvoicePreference = invoicePreference.kind === 'company' ||
      Boolean(invoicePreference.notificationEmail) ||
      (invoicePreference.kind === 'personal' && invoicePreference.carrier !== 'none');

    const adminClient = getSupabaseAdminClient();
    if (!adminClient) {
      return jsonResponse(isGuest ? {
        error: 'Guest order tracking is unavailable',
        code: 'GUEST_ORDER_LINK_UNAVAILABLE',
      } : {
        error: 'Member order tracking is unavailable',
        code: 'MEMBER_ORDER_LINK_UNAVAILABLE',
      }, { status: 503, headers: corsHeaders });
    }

    if (isGuest) {
      const hasForwardedIp = Boolean(request.headers.get('x-forwarded-for') || request.headers.get('x-real-ip'));
      const verification = await verifyTurnstileToken(turnstileToken as string, {
        remoteIp: hasForwardedIp ? getClientIp(request) : undefined,
        expectedAction: TURNSTILE_GUEST_CHECKOUT_ACTION,
      });
      if (verification === 'unavailable') {
        return jsonResponse({
          error: 'Guest checkout verification is unavailable',
          code: 'TURNSTILE_UNAVAILABLE',
        }, { status: 503, headers: corsHeaders });
      }
      if (verification === 'rejected') {
        return jsonResponse({
          error: 'Verification challenge failed',
          code: 'TURNSTILE_VERIFICATION_FAILED',
        }, { status: 403, headers: corsHeaders });
      }
    }

    // 貨到付款累計 2 次拒收或逾期未取件的帳號暫停購買（比照 LUCISSI）。放在訪客驗證之後，
    // 未通過驗證的請求無法探測某個 Email 是否停權；查詢失敗時放行，webhook 仍會取消停權帳號的新訂單。
    if (await emailPurchaseBlocked(adminClient as never, isGuest ? guestEmail : member?.email)) {
      return jsonResponse({
        error: PURCHASE_BLOCKED_MESSAGE,
        code: 'PURCHASE_BLOCKED',
      }, { status: 403, headers: corsHeaders });
    }

    // 首單免運只給第一次在 CARE 購物的 Email；不符合時不帶代碼，並列入 invalidDiscountCodes 讓購物車重新確認金額。
    const usableDiscountCodes = discountCodes?.some(isFirstOrderCode)
      && await emailHasPriorOrder(isGuest ? guestEmail : member?.email)
      ? discountCodes.filter((code) => !isFirstOrderCode(code))
      : discountCodes;

    const query = `
      mutation CreateCart($input: CartInput!) {
        cartCreate(input: $input) {
          cart {
            id
            checkoutUrl
            totalQuantity
            discountCodes {
              code
              applicable
            }
          }
          userErrors {
            field
            message
            code
          }
          warnings {
            code
            message
            target
          }
        }
      }
    `;

    // 訪客沿用同一個 attribute 名稱；webhook 解析器以它找回 checkout link。
    const checkoutLinkToken = randomUUID();
    const attributes: Array<{ key: string; value: string }> = [
      { key: '_saengak_member_link_token', value: checkoutLinkToken },
    ];
    if (invoicePreference.kind) {
      attributes.push({ key: '_invoice_kind', value: invoicePreference.kind });
    }
    if (invoicePreference.notificationEmail) {
      attributes.push({ key: '_invoice_notification_email', value: invoicePreference.notificationEmail });
    }
    if (invoicePreference.kind === 'personal') {
      if (invoicePreference.carrier) {
        attributes.push({ key: '_invoice_carrier', value: invoicePreference.carrier });
      }
      if (invoicePreference.carrierId) {
        attributes.push({ key: '_invoice_carrier_id', value: invoicePreference.carrierId });
      }
    } else {
      attributes.push({ key: '_invoice_tax_id', value: invoicePreference.taxId });
      attributes.push({ key: '_invoice_buyer_name', value: invoicePreference.buyerName });
    }

    if (hasSensitiveInvoicePreference) {
      const { error: preferenceError } = await adminClient.rpc(
        'save_checkout_invoice_preference',
        {
          p_shopify_store_domain: SHOPIFY_STORE_DOMAIN,
          p_shopify_cart_token: checkoutLinkToken,
          p_preference: invoicePreference,
        },
      );
      if (preferenceError) {
        console.error('Unable to persist invoice preference', {
          code: preferenceError.code,
        });
        return jsonResponse({
          error: 'Unable to secure invoice preference',
          code: 'INVOICE_PREFERENCE_PERSISTENCE_FAILED',
        }, { status: 502, headers: corsHeaders });
      }
    }

    const { error: linkError } = await adminClient
      .from('shopify_checkout_links')
      .upsert({
        shopify_store_domain: SHOPIFY_STORE_DOMAIN,
        shopify_cart_token: checkoutLinkToken,
        user_id: member?.id ?? null,
        checkout_kind: isGuest ? 'guest' : 'member',
        expires_at: new Date(Date.now() + 30 * 24 * 60 * 60 * 1000).toISOString(),
      }, { onConflict: 'shopify_store_domain,shopify_cart_token' });

    if (linkError) {
      console.error('Unable to persist checkout link', {
        code: linkError.code,
      });
      return jsonResponse(isGuest ? {
        error: 'Unable to link checkout to order history',
        code: 'GUEST_ORDER_LINK_FAILED',
      } : {
        error: 'Unable to link checkout to member order history',
        code: 'MEMBER_ORDER_LINK_FAILED',
      }, { status: 502, headers: corsHeaders });
    }

    // 查詢會員姓名、手機與台灣標準收件地址，準備預填至 Shopify Checkout
    // 訪客不查 profiles、不預填地址。
    let memberName = '';
    let memberPhone = '';
    let memberAddress = '';
    try {
      if (member && typeof adminClient.from === 'function') {
        const queryBuilder = adminClient.from('profiles') as any;
        if (typeof queryBuilder?.select === 'function') {
          const { data: memberProfile } = await queryBuilder
            .select('name, phone, address')
            .eq('id', member.id)
            .maybeSingle();

          if (memberProfile) {
            memberName = memberProfile.name || '';
            memberPhone = memberProfile.phone || '';
            memberAddress = memberProfile.address || '';
          }
        }
      }
    } catch (profileErr) {
      console.warn('讀取會員個人資料以預填結帳失敗（不阻斷結帳）:', profileErr);
    }

    if (member && !memberName) {
      memberName = (typeof member.user_metadata?.name === 'string' ? member.user_metadata.name : '') ||
        (typeof member.user_metadata?.full_name === 'string' ? member.user_metadata.full_name : '');
    }
    if (member && !memberPhone) {
      memberPhone = (typeof member.user_metadata?.phone === 'string' ? member.user_metadata.phone : '') ||
        (typeof member.phone === 'string' ? member.phone : '');
    }

    // 超商取貨時改預填門市地址：第一行為「[門市代碼] 門市地址」（ShipAny 服務點地址格式），公司欄位為超商與門市名稱。
    const addressComponents = parseTaiwanAddress(pickupPoint ? pickupPoint.address : memberAddress);
    const shopifyAddress = toShopifyMailingAddress(addressComponents, {
      name: memberName,
      phone: memberPhone,
    });
    if (pickupPoint) {
      shopifyAddress.address1 = formatPickupAddressLine(pickupPoint);
      attributes.push(
        { key: '_delivery_method', value: 'pickup' },
        { key: '_pickup_carrier', value: pickupPoint.carrier },
        { key: '_pickup_code', value: pickupPoint.code },
        { key: '_pickup_name', value: pickupPoint.name },
        { key: '_pickup_address', value: pickupPoint.address },
        { key: '_pickup_courier', value: pickupPoint.courier },
      );
    }
    if (homeMethod) attributes.push({ key: '_home_method', value: homeMethod });
    const pickupCompany = pickupPoint ? formatPickupCompanyLine(pickupPoint) : undefined;

    if (!pickupPoint && shopifyAddress.province) attributes.push({ key: '_shipping_province', value: shopifyAddress.province });
    if (!pickupPoint && shopifyAddress.city) attributes.push({ key: '_shipping_city', value: shopifyAddress.city });
    if (!pickupPoint && shopifyAddress.zip) attributes.push({ key: '_shipping_zip', value: shopifyAddress.zip });
    if (!pickupPoint && shopifyAddress.address1) attributes.push({ key: '_shipping_address1', value: shopifyAddress.address1 });
    if (shopifyAddress.firstName) attributes.push({ key: '_shipping_first_name', value: shopifyAddress.firstName });
    if (shopifyAddress.lastName) attributes.push({ key: '_shipping_last_name', value: shopifyAddress.lastName });
    if (shopifyAddress.phone) attributes.push({ key: '_shipping_phone', value: shopifyAddress.phone });

    const buyerIdentity: Record<string, unknown> = {
      countryCode: 'TW',
    };
    const buyerEmail = isGuest ? guestEmail : member?.email;
    if (buyerEmail) {
      buyerIdentity.email = buyerEmail;
    }
    if (shopifyAddress.phone) {
      buyerIdentity.phone = shopifyAddress.phone;
    }
    if (shopifyAddress.province || shopifyAddress.address1) {
      buyerIdentity.deliveryAddressPreferences = [
        {
          deliveryAddress: {
            address1: shopifyAddress.address1,
            city: shopifyAddress.city,
            province: shopifyAddress.province,
            zip: shopifyAddress.zip,
            country: 'TW',
            ...(pickupCompany ? { company: pickupCompany } : {}),
            ...(shopifyAddress.firstName ? { firstName: shopifyAddress.firstName } : {}),
            ...(shopifyAddress.lastName ? { lastName: shopifyAddress.lastName } : {}),
            ...(shopifyAddress.phone ? { phone: shopifyAddress.phone } : {}),
          },
        },
      ];
    }

    const cartInput: Record<string, unknown> = {
      lines: body.lines,
      attributes,
      buyerIdentity,
    };
    if (usableDiscountCodes && usableDiscountCodes.length > 0) {
      cartInput.discountCodes = usableDiscountCodes;
    }

    const shopifyResponse = await fetch(
      `https://${SHOPIFY_STORE_DOMAIN}/api/${SHOPIFY_API_VERSION}/graphql.json`,
      {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'X-Shopify-Storefront-Access-Token': SHOPIFY_STOREFRONT_PUBLIC_TOKEN,
          'Shopify-Storefront-Buyer-IP': getClientIp(request),
        },
        body: JSON.stringify({
          query,
          variables: { input: cartInput },
        }),
      },
    );

    const shopifyData = await shopifyResponse.json().catch(() => null) as ShopifyCartCreateResponse | null;
    if (!shopifyData) {
      return jsonResponse({
        error: 'Shopify Storefront API request failed',
        status: shopifyResponse.status,
      }, { status: 502, headers: corsHeaders });
    }

    if (Array.isArray(shopifyData.errors) && shopifyData.errors.length > 0) {
      const details = shopifyData.errors
        .map((error: { message?: string }) => error.message)
        .filter((message): message is string => Boolean(message));
      const storefrontLocked = details.some((message: string) =>
        /online store channel is locked/i.test(message)
      );
      return jsonResponse({
        error: storefrontLocked
          ? 'Shopify storefront is locked'
          : 'Shopify GraphQL request failed',
        code: storefrontLocked
          ? 'SHOPIFY_STOREFRONT_LOCKED'
          : 'SHOPIFY_GRAPHQL_ERROR',
        status: shopifyResponse.status,
        details,
      }, { status: storefrontLocked ? 503 : 502, headers: corsHeaders });
    }

    if (!shopifyResponse.ok) {
      return jsonResponse({
        error: 'Shopify Storefront API request failed',
        status: shopifyResponse.status,
      }, { status: 502, headers: corsHeaders });
    }

    const payload = shopifyData.data?.cartCreate;
    if (Array.isArray(payload?.userErrors) && payload.userErrors.length > 0) {
      return jsonResponse({
        error: 'Shopify rejected the cart',
        details: payload.userErrors,
      }, { status: 422, headers: corsHeaders });
    }

    if (!payload?.cart?.checkoutUrl || !payload?.cart?.id) {
      return jsonResponse({ error: 'Shopify did not return checkoutUrl' }, { status: 502, headers: corsHeaders });
    }

    const cartId = String(payload.cart.id);
    const cartToken = /^gid:\/\/shopify\/Cart\/([^?/#]{8,})(?:\?.*)?$/.exec(cartId)?.[1];
    if (!cartToken) {
      return jsonResponse({
        error: 'Shopify returned an invalid cart identifier',
        code: 'INVALID_SHOPIFY_CART_ID',
      }, { status: 502, headers: corsHeaders });
    }

    const invalidDiscountCodes = findInapplicableDiscountCodes(discountCodes, payload.cart.discountCodes);

    // 有收件地址（門市或會員地址）時 Shopify 才有運費選項可選。
    if (buyerIdentity.deliveryAddressPreferences) {
      await preselectDeliveryOption(
        (query, variables) => fetch(`https://${SHOPIFY_STORE_DOMAIN}/api/${SHOPIFY_API_VERSION}/graphql.json`, {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            'X-Shopify-Storefront-Access-Token': SHOPIFY_STOREFRONT_PUBLIC_TOKEN,
            'Shopify-Storefront-Buyer-IP': getClientIp(request),
          },
          body: JSON.stringify({ query, variables }),
          signal: AbortSignal.timeout(4000),
        }).then((res) => res.json()),
        cartId,
        pickupPoint
          ? { pickupLabel: pickupMethodLabel(pickupPoint.carrier) }
          : { homeLabel: homeMethod ? homeMethodLabel(homeMethod) : undefined },
      );
    }

    return jsonResponse({
      checkoutUrl: payload.cart.checkoutUrl,
      cartId: payload.cart.id,
      totalQuantity: payload.cart.totalQuantity,
      warnings: payload.warnings ?? [],
      orderTrackingLinked: !isGuest,
      checkoutKind: isGuest ? 'guest' : 'member',
      invalidDiscountCodes,
    }, { status: 200, headers: corsHeaders });

  } catch (error) {
    console.error('create-shopify-cart failed', error);
    return jsonResponse({ error: 'Unable to create checkout' }, { status: 500, headers: corsHeaders });
  }
}

async function handler(request: Request): Promise<Response> {
  if (request.method === 'OPTIONS') return OPTIONS(request);
  if (request.method === 'POST') return POST(request);
  return jsonResponse(
    { error: 'Method not allowed' },
    { status: 405, headers: { Allow: 'POST, OPTIONS' } },
  );
}

export default { fetch: handler };
