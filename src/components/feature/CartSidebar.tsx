import { useState, useEffect, useRef, useMemo } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useCart } from '../../contexts/CartContext';
import { useAuth } from '../../contexts/AuthContext';
import { formatTwd, getCartLineKey } from '../../domain/algorithms';
import { DEFAULT_FREE_SHIPPING_THRESHOLD, DEFAULT_SHIPPING_FEE, estimateCartTotals } from '../../domain/shipping';
import { 
  defaultInvoicePreference, 
  type InvoicePreference, 
  validateInvoicePreference,
  describeInvoicePreference,
} from '../../domain/invoice';
import {
  createShopifyCheckout,
  fetchGuestCheckoutEnabled,
  GUEST_CHECKOUT_DISABLED_ERROR_CODES,
  LOGIN_REQUIRED_ERROR_CODES,
  ShopifyCheckoutError,
  shouldReportCheckoutError,
  type GuestCheckoutDetails,
} from '../../lib/shopifyCheckout';
import { captureExceptionSafe } from '../../lib/sentry';
import { supabase } from '../../lib/supabase';
import {
  isValidTaiwanPhone,
  normalizeTaiwanPhone,
  getTaiwanPhoneErrorMessage,
} from '../../lib/phoneValidation';
import {
  fetchFirstOrderOffer,
  fetchUserCoupons,
  calculateDiscountAmount,
  fetchShippingSettings,
  computePostDiscountShippingWarning,
} from '../../lib/promotions';
import { isFirstOrderCode, resolveFirstOrder, type FirstOrderOffer } from '../../domain/firstOrderOffer';
import type { UserCoupon } from '../../types/promotions';
import AuthModal from './AuthModal';
import SignedOutCheckoutActions, {
  GUEST_EMAIL_ERROR_MESSAGE,
  getGuestCheckoutValidationError,
  isGuestCheckoutAvailable,
  type SignedOutCheckoutMode,
} from './SignedOutCheckoutActions';
import { isSealedCareProduct, SEALED_CARE_CART_NOTICE } from '../../domain/returnPolicy';
import { DEFAULT_PICKUP_SHIPPING_FEE, type DeliveryMethod, type PickupPoint } from '../../domain/pickupPoints';
import { fetchStorePickupSettings, loadDeliverySelection, saveDeliverySelection, type StorePickupSettings } from '../../lib/pickupPoints';
import {
  DISPATCH_PROMISE,
  PAYMENT_METHODS_SHORT,
  freeShippingThresholdFor,
  hasPickupFreeTier,
  nextFreeShippingStep,
  resolveShippingMethods,
  sortedHomeMethods,
  type HomeMethodId,
} from '../../domain/shippingMethods';
import PickupPointSelector from './PickupPointSelector';
import { compareAtPriceLabel } from '../../domain/solutionSection';
import {
  trackAddShippingInfo,
  trackBeginCheckout,
  trackCheckoutBlocked,
  trackGuestCheckoutStart,
  type CheckoutBlockedDetails,
  type FunnelItem,
} from '../../lib/funnelEvents';
import {
  LUCISSI_MEMBER_PERK_ENABLED,
  claimLucissiMemberPerk,
  fetchHasMyOrders,
  fetchMyMemberPerk,
  visibleMemberPerk,
  type MemberPerk,
} from '../../lib/memberPerk';
import {
  isMemberPerkFreeShippingCode,
  isMemberPerkSpent,
  isMemberPerkUsable,
  selectCartUpsellProducts,
  type UpsellProductCandidate,
} from '../../domain/cartUpsell';
import { getShopifyProducts } from '../../lib/shopify';
import { shopifyImageUrl } from '../../lib/shopifyImage';

export default function CartSidebar() {
  const navigate = useNavigate();
  const [checkoutMessage, setCheckoutMessage] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isAuthModalOpen, setIsAuthModalOpen] = useState(false);
  // 登入窗是為了結帳還是為了領取／查看優惠而開：只有結帳才在登入後繼續建立結帳
  const authIntentRef = useRef<'checkout' | 'claim' | 'browse'>('browse');
  const openAuthModal = (intent: 'checkout' | 'claim' | 'browse') => {
    authIntentRef.current = intent;
    setIsAuthModalOpen(true);
  };
  const [isPhoneModalOpen, setIsPhoneModalOpen] = useState(false);
  const [phoneNumberInput, setPhoneNumberInput] = useState('');
  const [phoneError, setPhoneError] = useState('');
  const [isSavingPhone, setIsSavingPhone] = useState(false);
  const [userProfilePhone, setUserProfilePhone] = useState<string | null>(null);
  const [invoicePreference, setInvoicePreference] = useState<InvoicePreference>(defaultInvoicePreference);
  const [isInvoiceOpen, setIsInvoiceOpen] = useState(false);
  const [isConfirmingClear, setIsConfirmingClear] = useState(false);
  const [userCoupons, setUserCoupons] = useState<UserCoupon[]>([]);
  const [memberPerkState, setMemberPerkState] = useState<{ ownerId: string; perk: MemberPerk } | null>(null);
  const [isClaimingPerk, setIsClaimingPerk] = useState(false);
  const [perkMessage, setPerkMessage] = useState('');
  const [upsellCatalog, setUpsellCatalog] = useState<UpsellProductCandidate[]>([]);
  // 用 ref 記錄是否已發出請求：若用 state，設值後 effect 重跑會先執行清理並丟掉進行中的請求結果，推薦區塊永遠不會出現
  const upsellCatalogRequestedRef = useRef(false);
  const isMountedRef = useRef(true);
  const [isCouponSectionOpen, setIsCouponSectionOpen] = useState(false);
  const [selectedCouponCode, setSelectedCouponCode] = useState<string>('');
  const [manualCouponInput, setManualCouponInput] = useState<string>('');
  const [shippingSettings, setShippingSettings] = useState({ freeShippingThreshold: DEFAULT_FREE_SHIPPING_THRESHOLD, defaultShippingFee: DEFAULT_SHIPPING_FEE });
  const [firstOrderOffer, setFirstOrderOffer] = useState<FirstOrderOffer | null>(null);
  // 已知不是首次購物：會員已有訂單，或結帳 API 拒絕了這個 Email（換 Email 或換帳號時重設）
  const [firstOrderIneligible, setFirstOrderIneligible] = useState(false);
  const [guestCheckoutEnabled, setGuestCheckoutEnabled] = useState(false);
  const [storePickup, setStorePickup] = useState<StorePickupSettings>({ enabled: false, shippingFee: DEFAULT_PICKUP_SHIPPING_FEE });
  const [deliveryMethod, setDeliveryMethod] = useState<DeliveryMethod>(() => loadDeliverySelection().method);
  const [pickupPoint, setPickupPoint] = useState<PickupPoint | null>(() => loadDeliverySelection().pickupPoint);
  const [homeMethod, setHomeMethod] = useState<HomeMethodId | null>(() => loadDeliverySelection().homeMethod);
  const [signedOutMode, setSignedOutMode] = useState<SignedOutCheckoutMode>('member');
  const [guestEmail, setGuestEmail] = useState('');
  const [guestCaptchaToken, setGuestCaptchaToken] = useState('');
  const [guestCaptchaResetKey, setGuestCaptchaResetKey] = useState(0);
  const [guestEmailError, setGuestEmailError] = useState('');
  const [guestEmailFocusKey, setGuestEmailFocusKey] = useState(0);
  const { user, isLoading: isAuthLoading } = useAuth();
  const activeMemberPerk = visibleMemberPerk(memberPerkState, user?.id);
  const canGuestCheckout = isGuestCheckoutAvailable(Boolean(user), guestCheckoutEnabled);
  const isGuestMode = canGuestCheckout && signedOutMode === 'guest';

  const { 
    items, 
    addToCart,
    removeFromCart, 
    updateQuantity, 
    clearCart, 
    getTotalPrice, 
    isCartOpen, 
    setIsCartOpen,
    validateAndPruneCart,
    prunedNotice,
    setPrunedNotice
  } = useCart();

  // 當購物車開啟時，自動審查商品庫存是否依然有效
  useEffect(() => {
    if (isCartOpen && items.length > 0) {
      void validateAndPruneCart();
    }
  }, [isCartOpen, validateAndPruneCart]);

  // 當購物車開啟時，自動載入會員專屬優惠券與首單免運狀態
  useEffect(() => {
    if (!isCartOpen || !user?.id) return;
    let active = true;
    void fetchUserCoupons(user.id).then((coupons) => {
      if (active) setUserCoupons(coupons.filter((c) => c.status === 'available'));
    });
    if (LUCISSI_MEMBER_PERK_ENABLED) {
      void fetchMyMemberPerk().then((row) => {
        if (active && row) {
          setMemberPerkState({ ownerId: user.id, perk: row });
        }
      });
    }
    void fetchHasMyOrders(user.id).then((hasOrders) => {
      if (active && hasOrders) setFirstOrderIneligible(true);
    });
    return () => {
      active = false;
    };
  }, [isCartOpen, user?.id]);

  // 購物車開啟且尚未免運時，按需載入一次精簡商品清單供「湊免運推薦」使用
  useEffect(() => {
    if (!isCartOpen || items.length === 0 || upsellCatalogRequestedRef.current) return;
    upsellCatalogRequestedRef.current = true;
    void getShopifyProducts({ first: 30, fields: 'list' })
      .then((catalog) => {
        if (!isMountedRef.current) return;
        setUpsellCatalog(
          (catalog || []).map((p) => ({
            id: p.id,
            name: p.name || p.title,
            price: p.price,
            originalPrice: p.originalPrice,
            image: p.image,
            availableForSale: p.availableForSale,
            variants: p.variants?.map((v) => ({
              id: v.id,
              title: v.title,
              price: v.price,
              availableForSale: v.availableForSale,
              quantityAvailable: v.quantityAvailable,
            })),
          })),
        );
      })
      .catch(() => {
        // 湊免運推薦為加分區塊，讀取失敗不影響正常結帳；下次開啟購物車再試
        upsellCatalogRequestedRef.current = false;
      });
  }, [isCartOpen, items.length]);

  useEffect(() => {
    isMountedRef.current = true;
    return () => {
      isMountedRef.current = false;
    };
  }, []);

  // 當購物車開啟且 user 存在時，預先載入會員手機號碼
  useEffect(() => {
    if (isCartOpen && user?.id) {
      void supabase
        .from('profiles')
        .select('phone')
        .eq('id', user.id)
        .maybeSingle()
        .then(({ data }) => {
          if (data?.phone) {
            setUserProfilePhone(data.phone);
          }
        });
    }
  }, [isCartOpen, user?.id]);

  // 讀取超商取貨開關、運費與超商免運門檻（site_settings.store_pickup_enabled、pickup_shipping_fee、sf_home_shipping_fee、pickup_free_shipping_threshold，公開設定）
  useEffect(() => {
    if (isCartOpen) {
      void fetchStorePickupSettings().then(setStorePickup);
    }
  }, [isCartOpen]);

  useEffect(() => {
    saveDeliverySelection({ method: deliveryMethod, pickupPoint, homeMethod });
  }, [deliveryMethod, pickupPoint, homeMethod]);

  // 開關關閉時一律宅配
  const isPickupSelected = storePickup.enabled && deliveryMethod === 'pickup';

  // 未登入時讀取訪客結帳開關（site_settings.guest_checkout_enabled，公開設定）
  useEffect(() => {
    if (isCartOpen && !isAuthLoading && !user) {
      void fetchGuestCheckoutEnabled().then(setGuestCheckoutEnabled);
    }
  }, [isCartOpen, isAuthLoading, user]);

  // 關閉購物車時清除 Turnstile token，避免下次送出已過期的舊 token
  useEffect(() => {
    if (!isCartOpen) {
      setGuestCaptchaToken('');
    }
  }, [isCartOpen]);

  // 登入狀態改變時回到預設的會員結帳，並清除訪客驗證與舊帳號禮遇狀態
  useEffect(() => {
    setSignedOutMode('member');
    setGuestCaptchaToken('');
    setGuestEmailError('');
    setPerkMessage('');
    setMemberPerkState(null);
    setFirstOrderIneligible(false);
  }, [user?.id]);

  // 當購物車開啟時，自動同步後台免運門檻設定，避免與 site_settings 脫鉤
  useEffect(() => {
    if (isCartOpen) {
      void fetchShippingSettings().then(setShippingSettings);
      void fetchFirstOrderOffer().then(setFirstOrderOffer);
    }
  }, [isCartOpen]);

  const totalPrice = getTotalPrice();

  // 配送方式與運費比照 LUCISSI（src/domain/shippingMethods.ts）；宅配沒選過時預設最便宜的。
  const shippingMethods = resolveShippingMethods({
    freeShippingThreshold: shippingSettings.freeShippingThreshold,
    pickupFreeShippingThreshold: storePickup.pickupFreeShippingThreshold,
    defaultShippingFee: shippingSettings.defaultShippingFee,
    sfHomeShippingFee: storePickup.sfHomeShippingFee,
    pickupShippingFee: storePickup.shippingFee,
    pickupEnabled: storePickup.enabled,
  });
  const selectedHomeMethod = shippingMethods.homeMethods.find((method) => method.id === homeMethod)
    ?? sortedHomeMethods(shippingMethods)[0];
  // 免運門檻依配送方式：超商取貨 NT$699、宅配 NT$1,500（比照 lucissi.com）
  const selectedFreeShippingThreshold = freeShippingThresholdFor(shippingMethods, isPickupSelected);

  const activeCoupon = userCoupons.find((c) => c.coupon_code === selectedCouponCode);
  const discountCalculation = activeCoupon?.promotion
    ? calculateDiscountAmount(activeCoupon.promotion, totalPrice)
    : { amount: 0, isEligible: true, shortfall: 0 };

  const shippingWarning = computePostDiscountShippingWarning(
    totalPrice,
    discountCalculation.amount,
    selectedFreeShippingThreshold,
  );

  const hasMemberPerkFreeShipping = isMemberPerkFreeShippingCode(selectedCouponCode, activeMemberPerk);
  // 首單免運：達最低消費就自動套用，不必領碼或登入；已達滿額免運、或顧客選了其他折扣碼時不使用
  const firstOrderFor = (freeShippingThreshold: number) => resolveFirstOrder({
    offer: firstOrderOffer,
    subtotal: totalPrice,
    freeShippingThreshold,
    selectedCode: selectedCouponCode,
    ineligible: firstOrderIneligible,
  });
  const firstOrder = firstOrderFor(selectedFreeShippingThreshold);
  const firstOrderApplied = firstOrder.status === 'applied';
  const hasFreeShippingCoupon =
    firstOrderApplied ||
    hasMemberPerkFreeShipping ||
    (activeCoupon?.promotion?.discount_type === 'free_shipping' && discountCalculation.isEligible);
  const cartEstimate = estimateCartTotals({
    subtotal: totalPrice,
    discountAmount: discountCalculation.amount,
    freeShippingThreshold: selectedFreeShippingThreshold,
    shippingFee: isPickupSelected ? storePickup.shippingFee : selectedHomeMethod.fee,
    hasFreeShippingCoupon,
  });
  // 進度條比照 LUCISSI：先超商門檻、再宅配門檻；用了免運折扣碼時直接顯示已免運
  const freeShippingStep = nextFreeShippingStep(cartEstimate.discountedSubtotal, shippingMethods);
  const freeShippingDone = freeShippingStep.tier === 'all' || hasFreeShippingCoupon
    || (cartEstimate.isFreeShipping && !hasPickupFreeTier(shippingMethods));
  const freeShippingProgress = freeShippingDone
    ? 100
    : firstOrder.status === 'short' ? Math.round((totalPrice / firstOrder.minSpend) * 100) : freeShippingStep.percent;
  // 湊免運的差額：首次購物先看首單免運的最低消費，比滿額免運近
  const freeShippingRemaining = firstOrder.status === 'short' ? firstOrder.remaining : freeShippingStep.remaining;
  // 配送方式按鈕各自判斷：門檻不同，未選的那一種也要顯示正確的運費
  const homeShipsFree = hasFreeShippingCoupon
    || firstOrderFor(shippingMethods.freeShippingThreshold).status === 'applied'
    || cartEstimate.discountedSubtotal >= shippingMethods.freeShippingThreshold;
  const pickupShipsFree = hasFreeShippingCoupon
    || cartEstimate.discountedSubtotal >= freeShippingThresholdFor(shippingMethods, true);
  const upsellProducts = useMemo(() => {
    if (freeShippingDone || freeShippingRemaining <= 0) return [];
    return selectCartUpsellProducts(items, upsellCatalog, freeShippingRemaining, 2);
  }, [freeShippingDone, freeShippingRemaining, items, upsellCatalog]);

  const checkUserPhone = async (): Promise<boolean> => {
    if (userProfilePhone && isValidTaiwanPhone(userProfilePhone)) {
      return true;
    }
    if (!user?.id) return false;

    try {
      const { data } = await supabase
        .from('profiles')
        .select('phone')
        .eq('id', user.id)
        .maybeSingle();

      const phone = data?.phone || (user.user_metadata?.phone as string) || (user.phone as string) || '';
      if (phone && isValidTaiwanPhone(phone)) {
        setUserProfilePhone(phone);
        return true;
      }
    } catch (err) {
      console.warn('檢查會員手機失敗:', err);
    }
    return false;
  };

  const handleSavePhoneAndCheckout = async (e: React.FormEvent) => {
    e.preventDefault();
    setPhoneError('');
    const err = getTaiwanPhoneErrorMessage(phoneNumberInput);
    if (err) {
      setPhoneError(err);
      return;
    }

    const normalized = normalizeTaiwanPhone(phoneNumberInput);
    setIsSavingPhone(true);
    try {
      if (user?.id) {
        const { error: updateErr } = await supabase
          .from('profiles')
          .update({ phone: normalized })
          .eq('id', user.id);

        if (updateErr) throw updateErr;

        await supabase.auth.updateUser({
          data: { phone: normalized }
        }).catch(() => {});

        setUserProfilePhone(normalized);
      }

      setIsPhoneModalOpen(false);
      setCheckoutMessage('手機號碼已設定完成，正在建立會員專屬結帳...');
      await submitCheckout();
    } catch (saveErr: any) {
      setPhoneError(saveErr?.message || '儲存手機號碼失敗，請稍後再試');
    } finally {
      setIsSavingPhone(false);
    }
  };

  const funnelItems = (): FunnelItem[] =>
    items.map((item) => ({
      id: item.id,
      name: item.name,
      variant: item.variantTitle,
      price: item.price,
      quantity: item.quantity,
    }));

  // 配送方式事件：同一個選擇重複點不重送
  const lastShippingTierRef = useRef<string | null>(null);
  const reportShippingTier = (tier: string) => {
    if (lastShippingTierRef.current === tier) return;
    lastShippingTierRef.current = tier;
    trackAddShippingInfo(funnelItems(), tier);
  };
  const handleDeliveryMethodChange = (method: DeliveryMethod) => {
    setDeliveryMethod(method);
    if (method === 'home') reportShippingTier(`home:${selectedHomeMethod.id}`);
    else reportShippingTier(pickupPoint ? `pickup:${pickupPoint.carrier}` : 'pickup');
  };
  const handleHomeMethodChange = (method: HomeMethodId) => {
    setHomeMethod(method);
    reportShippingTier(`home:${method}`);
  };
  const handlePickupPointChange = (point: PickupPoint | null) => {
    setPickupPoint(point);
    if (point) reportShippingTier(`pickup:${point.carrier}`);
  };

  const reportCheckoutBlocked = (details: CheckoutBlockedDetails) => {
    try {
      trackCheckoutBlocked(funnelItems(), details);
    } catch {
      // 分析事件不能影響結帳
    }
  };

  const submitCheckout = async (guest?: GuestCheckoutDetails) => {
    const checkoutKind = guest ? 'guest' : 'member';
    setIsSubmitting(true);
    try {
      const shopifyLines = items.map(item => {
        const id = item.variantId || item.id;
        const merchandiseId = id.includes('gid://') ? id : `gid://shopify/ProductVariant/${id}`;
        return { merchandiseId, quantity: item.quantity };
      });
      
      // 訪客不可使用會員優惠，只會帶首單免運；顧客自己選的折扣碼優先
      const discountCode = (guest ? '' : selectedCouponCode.trim()) || (firstOrder.status === 'applied' ? firstOrder.code : '');
      const discountCodes = discountCode ? [discountCode] : undefined;
      const result = await createShopifyCheckout(
        shopifyLines,
        invoicePreference,
        discountCodes,
        guest,
        isPickupSelected ? { pickupPoint } : { pickupPoint: null, homeMethod: selectedHomeMethod.id },
      );
      if (result.invalidDiscountCodes.some(isFirstOrderCode)) {
        reportCheckoutBlocked({ checkoutKind, step: 'discount', reason: 'first_order_ineligible' });
        setFirstOrderIneligible(true);
        setSelectedCouponCode('');
        if (guest) {
          // 這次的 Turnstile token 已用掉，重新驗證後才能再送出
          setGuestCaptchaToken('');
          setGuestCaptchaResetKey((key) => key + 1);
        }
        setCheckoutMessage('首單免運無法套用到這筆訂單（限首次購物、每人一次），已改回一般運費。請確認金額後再次點擊結帳。');
        return;
      }
      if (result.invalidDiscountCodes.length > 0) {
        reportCheckoutBlocked({ checkoutKind, step: 'discount', reason: 'discount_code_invalid' });
        setSelectedCouponCode('');
        setCheckoutMessage(
          `折扣碼 ${result.invalidDiscountCodes.join('、')} 目前無法套用（可能未達門檻、已達使用上限或已失效），已為您移除，請確認金額後再次點擊結帳。`
        );
        return;
      }
      trackBeginCheckout(funnelItems(), result.checkoutKind);
      window.location.href = result.checkoutUrl;
    } catch (err: any) {
      const msg = err?.message || '建立結帳失敗，請稍後再試。';
      setCheckoutMessage(msg);
      if (guest) {
        // Turnstile token 只能使用一次，送出後不論成敗都要重新驗證
        setGuestCaptchaToken('');
        setGuestCaptchaResetKey((key) => key + 1);
      }
      const code = err instanceof ShopifyCheckoutError ? err.code : undefined;
      reportCheckoutBlocked({
        checkoutKind,
        step: 'create_cart',
        reason: err instanceof ShopifyCheckoutError ? 'api_error' : 'request_failed',
        errorCode: code,
      });
      if (code === 'STORE_PICKUP_DISABLED') {
        setStorePickup((current) => ({ ...current, enabled: false }));
        setDeliveryMethod('home');
      }
      if (code === 'PICKUP_POINT_INVALID') {
        setPickupPoint(null);
      }
      if (guest && code && GUEST_CHECKOUT_DISABLED_ERROR_CODES.has(code)) {
        // 後台已關閉訪客結帳或驗證服務不可用：收起訪客選項，只留會員結帳
        setGuestCheckoutEnabled(false);
      }
      if (guest && code === 'GUEST_EMAIL_REQUIRED') {
        setGuestEmailError(GUEST_EMAIL_ERROR_MESSAGE);
        setGuestEmailFocusKey((key) => key + 1);
      }
      const needsLogin = code ? LOGIN_REQUIRED_ERROR_CODES.has(code) : /登入|會員登入狀態/.test(msg);
      if (needsLogin) {
        openAuthModal('checkout');
      } else if (shouldReportCheckoutError(code)) {
        captureExceptionSafe(err, { source: guest ? 'CartSidebarGuestCheckout' : 'CartSidebarCheckout' });
      }
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleCheckout = async () => {
    setCheckoutMessage('');
    if (items.length === 0) {
      setCheckoutMessage('購物車是空的，尚無法進行結帳。');
      return;
    }

    const invoiceError = validateInvoicePreference(invoicePreference);
    if (invoiceError) {
      reportCheckoutBlocked({ checkoutKind: 'member', step: 'validation', reason: 'invoice_invalid' });
      setCheckoutMessage(invoiceError);
      setIsInvoiceOpen(true);
      return;
    }

    if (isPickupSelected && !pickupPoint) {
      reportCheckoutBlocked({ checkoutKind: 'member', step: 'validation', reason: 'pickup_point_missing' });
      setCheckoutMessage('請先選擇取貨門市，或改選宅配。');
      return;
    }

    if (isAuthLoading) {
      setCheckoutMessage('正在確認會員登入狀態，請稍候。');
      return;
    }

    if (!user) {
      setCheckoutMessage('結帳前請先登入或註冊會員；購物車內容會保留。');
      openAuthModal('checkout');
      return;
    }

    const hasPhone = await checkUserPhone();
    if (!hasPhone) {
      setPhoneNumberInput('');
      setPhoneError('');
      setIsPhoneModalOpen(true);
      return;
    }

    await submitCheckout();
  };

  const handleGuestCheckout = async () => {
    setCheckoutMessage('');
    if (items.length === 0) {
      setCheckoutMessage('購物車是空的，尚無法進行結帳。');
      return;
    }

    const invoiceError = validateInvoicePreference(invoicePreference);
    if (invoiceError) {
      reportCheckoutBlocked({ checkoutKind: 'guest', step: 'validation', reason: 'invoice_invalid' });
      setCheckoutMessage(invoiceError);
      setIsInvoiceOpen(true);
      return;
    }

    if (isPickupSelected && !pickupPoint) {
      reportCheckoutBlocked({ checkoutKind: 'guest', step: 'validation', reason: 'pickup_point_missing' });
      setCheckoutMessage('請先選擇取貨門市，或改選宅配。');
      return;
    }

    const guestError = getGuestCheckoutValidationError(guestEmail, guestCaptchaToken);
    if (guestError) {
      reportCheckoutBlocked({
        checkoutKind: 'guest',
        step: guestError.field === 'email' ? 'validation' : 'captcha',
        reason: guestError.field === 'email' ? 'email_invalid' : 'captcha_missing',
      });
      if (guestError.field === 'email') {
        setGuestEmailError(guestError.message);
        setGuestEmailFocusKey((key) => key + 1);
      } else {
        setCheckoutMessage(guestError.message);
      }
      return;
    }

    await submitCheckout({ email: guestEmail.trim(), turnstileToken: guestCaptchaToken });
  };

  const handleChooseGuestCheckout = () => {
    trackGuestCheckoutStart(funnelItems());
    setCheckoutMessage('');
    setSelectedCouponCode('');
    setIsCouponSectionOpen(false);
    setSignedOutMode('guest');
  };

  const handleClaimAndApplyMemberPerk = async () => {
    if (!user?.id) {
      openAuthModal('claim');
      return;
    }
    if (isMemberPerkUsable(activeMemberPerk)) {
      setSelectedCouponCode(activeMemberPerk.coupon_code);
      setPerkMessage(`已套用首單免運代碼 ${activeMemberPerk.coupon_code}`);
      return;
    }

    const claimingFor = user.id;
    setIsClaimingPerk(true);
    setPerkMessage('');
    const result = await claimLucissiMemberPerk();
    setIsClaimingPerk(false);
    if (result.success && result.perk) {
      setMemberPerkState({ ownerId: claimingFor, perk: result.perk });
      if (isMemberPerkUsable(result.perk)) {
        setSelectedCouponCode(result.perk.coupon_code);
        setPerkMessage(`已領取並套用首單免運代碼 ${result.perk.coupon_code}`);
      }
      return;
    }
    setPerkMessage(result.message || '暫時無法領取，請稍後再試');
  };

  const handleAuthenticated = async () => {
    setIsAuthModalOpen(false);
    const intent = authIntentRef.current;
    authIntentRef.current = 'browse';
    // 登入後先檢查會員是否已有首單免運代碼，並停留在購物車讓顧客確認優惠與金額，避免還沒領碼／套碼就被硬跳結帳頁
    if (LUCISSI_MEMBER_PERK_ENABLED && !selectedCouponCode && !firstOrderApplied) {
      const existingPerk = await fetchMyMemberPerk().catch(() => null);
      if (isMemberPerkUsable(existingPerk)) {
        const { data: sessionData } = await supabase.auth.getSession();
        const uid = sessionData.session?.user?.id;
        if (uid) setMemberPerkState({ ownerId: uid, perk: existingPerk });
        setSelectedCouponCode(existingPerk.coupon_code);
        setCheckoutMessage(`登入成功，已自動為您套用首單免運代碼 ${existingPerk.coupon_code}；確認金額後請點擊「前往結帳」。`);
        return;
      }
      if (!existingPerk && !firstOrderOffer) {
        setCheckoutMessage('登入成功！若為首次購物，可先點擊上方「一鍵領取並套用」首單免運，或直接點擊「前往結帳」。');
        return;
      }
    }
    // 為了領取優惠或查看折價券而登入：不論優惠狀態都留在購物車，不直接建立結帳（也避免跳過發票、門市等檢查）
    if (intent !== 'checkout') {
      setCheckoutMessage('登入成功！確認購物車內容後請點擊「前往結帳」。');
      return;
    }
    setCheckoutMessage('登入成功，正在確認會員資料...');
    const hasPhone = await checkUserPhone();
    if (!hasPhone) {
      setPhoneNumberInput('');
      setPhoneError('');
      setIsPhoneModalOpen(true);
      return;
    }
    setCheckoutMessage('資料確認完成，正在建立會員專屬結帳。');
    void submitCheckout();
  };

  const handleProductClick = (item: any) => {
    const productId = String(item.id);
    const numericId = productId.includes('gid://shopify/Product/')
      ? productId.split('/').pop()
      : productId;
    setIsCartOpen(false);
    navigate(`/product/${numericId}`);
  };

  if (!isCartOpen) return null;

  // 結帳按鈕區：訪客結帳展開時放在捲動區（含 Email 與安全驗證），其他時候放在底部列。
  // 訪客模式的訊息顯示在訪客送出按鈕旁（SignedOutCheckoutActions），避免手機上捲出可視範圍
  const checkoutActions = (
    <>
      {checkoutMessage && !isGuestMode && (
        <p className="rounded-sm bg-amber-50 px-3 py-2 text-xs text-amber-800" role="status" data-testid="checkout-message">
          {checkoutMessage}
        </p>
      )}

      {canGuestCheckout ? (
        <SignedOutCheckoutActions
          mode={signedOutMode}
          guestEmail={guestEmail}
          guestEmailError={guestEmailError}
          emailFocusKey={guestEmailFocusKey}
          message={isGuestMode ? checkoutMessage : ''}
          isBusy={isSubmitting}
          captchaResetKey={guestCaptchaResetKey}
          firstOrderApplied={firstOrderApplied}
          onGuestEmailChange={(email) => {
            setGuestEmail(email);
            setFirstOrderIneligible(false);
            setGuestEmailError('');
          }}
          onCaptchaTokenChange={setGuestCaptchaToken}
          onCaptchaIssue={(issue) => reportCheckoutBlocked({
            checkoutKind: 'guest',
            step: 'captcha',
            reason: `captcha_${issue.kind}`,
            errorCode: issue.code,
          })}
          onMemberCheckout={() => void handleCheckout()}
          onChooseGuestCheckout={handleChooseGuestCheckout}
          onSubmitGuestCheckout={() => void handleGuestCheckout()}
        />
      ) : (
      <button
        onClick={handleCheckout}
        disabled={isSubmitting || isAuthLoading}
        data-testid="checkout-button"
        className="w-full bg-brand text-white py-3 rounded-sm font-semibold hover:bg-brand active:bg-brand transition-all cursor-pointer shadow-md text-sm flex items-center justify-center gap-2 disabled:opacity-70 disabled:cursor-wait"
        style={{ fontFamily: "Noto Sans TC, sans-serif" }}
      >
        {isSubmitting || isAuthLoading ? (
           <>
             <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin"></div>
             <span>{isAuthLoading ? '確認會員狀態...' : '處理中...'}</span>
           </>
        ) : (
           <span>{user ? '前往結帳' : '登入會員後結帳'}</span>
        )}
      </button>
      )}
    </>
  );

  return (
    <>
      {/* Backdrop */}
      <div 
        className="fixed inset-0 bg-black/50 z-40 transition-opacity"
        onClick={() => setIsCartOpen(false)}
      />
      
      {/* Cart Sidebar */}
      <div className="fixed right-0 top-0 h-full w-full sm:w-[420px] bg-white shadow-2xl z-50 flex flex-col animate-slide-in">
        {/* Header */}
        <div className="flex items-center justify-between px-6 py-4 border-b border-gray-200 bg-white shrink-0">
          <h2 className="text-lg font-bold text-gray-900 flex items-center gap-2" style={{ fontFamily: "Noto Sans TC, sans-serif" }}>
            購物車 <span className="text-brand font-semibold text-base">({items.length} 件商品)</span>
          </h2>
          <button
            onClick={() => setIsCartOpen(false)}
            className="w-9 h-9 flex items-center justify-center hover:bg-gray-100 rounded-lg transition-colors cursor-pointer text-gray-500 hover:text-gray-900"
            aria-label="關閉購物車"
          >
            <span className="text-2xl leading-none" aria-hidden="true">×</span>
          </button>
        </div>

        {/* 手機上整個抽屜只有一個捲動區（免運條、商品、明細、優惠、配送、發票），結帳按鈕固定在底部列（2026-12-07）。
            之前商品列表與頁尾各自捲動，頁尾佔 65% 高度，手機上商品只剩約 90px、結帳按鈕要捲到頁尾底部才看得到。 */}
        <div className="flex-1 min-h-0 overflow-y-auto overscroll-contain" data-testid="cart-scroll-body">
        {/* 免運門檻提示條 */}
        {items.length > 0 && (
          <div className="bg-blush/70 border-b border-blush px-6 py-3">
            <div className="flex items-center justify-between text-xs mb-1.5">
              <span className="font-medium text-brand">
                {firstOrderApplied ? (
                  <span className="text-brand font-bold" data-testid="cart-first-order-applied">首單免運已自動套用</span>
                ) : firstOrder.status === 'short' ? (
                  <span data-testid="cart-first-order-short">首次購物再消費 <strong className="text-brand font-bold">{formatTwd(firstOrder.remaining)}</strong> 即可<strong>免運</strong>，不用註冊</span>
                ) : hasFreeShippingCoupon ? (
                  <span className="text-brand font-bold">已套用免運優惠，這筆訂單免運</span>
                ) : freeShippingDone ? (
                  <span className="text-brand font-bold">🎉 {shippingMethods.pickupMethods.length ? '宅配與超商取貨皆已免運' : '已達成免運門檻'}</span>
                ) : freeShippingStep.tier === 'pickup' ? (
                  <span>再消費 <strong className="text-brand font-bold">{formatTwd(freeShippingStep.remaining)}</strong> 即可享<strong>超商取貨免運</strong></span>
                ) : hasPickupFreeTier(shippingMethods) ? (
                  <span>超商取貨已免運；宅配再消費 <strong className="text-brand font-bold">{formatTwd(freeShippingStep.remaining)}</strong> 也免運</span>
                ) : (
                  <span>再消費 <strong className="text-brand font-bold">{formatTwd(freeShippingStep.remaining)}</strong> 即可享<strong>免運優惠</strong></span>
                )}
              </span>
              <span className="font-semibold text-brand">{freeShippingProgress}%</span>
            </div>
            <div className="w-full bg-blush/50 rounded-full h-1.5 overflow-hidden">
              <div 
                className="bg-brand h-1.5 rounded-full transition-all duration-300"
                style={{ width: `${freeShippingProgress}%` }}
              />
            </div>
          </div>
        )}

        {/* 缺貨自動移除提醒橫幅 */}
        {prunedNotice && (
          <div className="bg-amber-50 border-b border-amber-200 px-6 py-3.5 flex items-start gap-3 animate-fade-in" role="alert" data-testid="cart-pruned-notice">
            <div className="w-5 h-5 rounded-full bg-amber-200 flex items-center justify-center shrink-0 text-amber-800 text-xs font-bold mt-0.5">
              !
            </div>
            <div className="flex-1 text-xs text-amber-900 leading-relaxed font-medium">
              {prunedNotice}
            </div>
            <button
              type="button"
              onClick={() => setPrunedNotice(null)}
              className="text-amber-600 hover:text-amber-900 text-sm leading-none p-1 cursor-pointer"
              aria-label="關閉提醒"
            >
              ×
            </button>
          </div>
        )}

        {/* Cart Items List */}
        <div className={`px-6 py-4 space-y-3 ${items.length === 0 ? 'h-full' : ''}`}>
          {items.length === 0 ? (
            <div className="flex flex-col items-center justify-center h-full text-center py-16">
              <div className="w-16 h-16 bg-gray-100 rounded-full flex items-center justify-center mb-3 text-gray-400">
                <svg className="w-8 h-8" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M16 11V7a4 4 0 00-8 0v4M5 9h14l1 12H4L5 9z" />
                </svg>
              </div>
              <p className="text-base text-gray-700 font-medium" style={{ fontFamily: "Noto Sans TC, sans-serif" }}>
                購物車是空的
              </p>
              <p className="text-xs text-gray-500 mt-1" style={{ fontFamily: "Noto Sans TC, sans-serif" }}>
                快去挑選喜歡的商品吧！
              </p>
              <button
                type="button"
                onClick={() => {
                  setIsCartOpen(false);
                  navigate('/products');
                }}
                data-testid="empty-cart-browse-button"
                className="mt-5 bg-brand px-6 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-brand-ink cursor-pointer"
              >
                瀏覽全部商品
              </button>
            </div>
          ) : (
            <div className="space-y-3">
              {items.map((item) => {
                const lineKey = getCartLineKey(item);
                return (
                  <div 
                    key={lineKey} 
                    className="flex items-start gap-3 p-3.5 bg-gray-50/80 hover:bg-gray-50 border border-gray-100 rounded-xl transition-all"
                  >
                    {/* Product Image */}
                    <div 
                      className="w-16 h-16 bg-white rounded-lg overflow-hidden shrink-0 cursor-pointer border border-gray-200/60"
                      onClick={() => handleProductClick(item)}
                    >
                      <img
                        src={shopifyImageUrl(item.image, 200)}
                        alt={item.name}
                        className="w-full h-full object-cover hover:scale-105 transition-transform"
                      />
                    </div>

                    {/* Product Info */}
                    <div className="flex-1 min-w-0">
                      <h3 
                        className="text-xs font-semibold text-gray-900 line-clamp-2 cursor-pointer hover:text-brand transition-colors leading-snug mb-1"
                        style={{ fontFamily: "Noto Sans TC, sans-serif" }}
                        onClick={() => handleProductClick(item)}
                      >
                        {item.name}
                      </h3>

                      {item.variantTitle && item.variantTitle !== 'Default Title' && (
                        <div className="inline-block bg-blush text-brand border border-blush text-[10px] px-1.5 py-0.5 rounded-sm font-medium mb-1.5">
                          {item.variantTitle}
                        </div>
                      )}
                      
                      <div className="flex items-baseline gap-1.5 mb-2">
                        <span className="text-sm font-bold text-brand" style={{ fontFamily: "Noto Sans TC, sans-serif" }}>
                          {formatTwd(item.price)}
                        </span>
                        {item.originalPrice && item.originalPrice > item.price && (
                          <span className={`text-[11px] text-gray-500 ${compareAtPriceLabel(item).struck ? 'line-through' : ''}`} style={{ fontFamily: "Noto Sans TC, sans-serif" }}>
                            {compareAtPriceLabel(item).prefix}{formatTwd(item.originalPrice)}
                          </span>
                        )}
                      </div>

                      {/* Quantity Controls */}
                      <div className="flex items-center justify-between">
                        <div className="flex items-center gap-2 bg-white border border-gray-200 rounded-lg px-2 py-1">
                          <button
                            onClick={() => updateQuantity(lineKey, item.quantity - 1)}
                            className="w-5 h-5 flex items-center justify-center text-gray-500 hover:text-brand hover:bg-blush rounded-sm transition-colors cursor-pointer"
                            aria-label="減少數量"
                          >
                            <span className="text-sm leading-none font-medium" aria-hidden="true">−</span>
                          </button>
                          <span className="text-xs font-bold text-gray-900 min-w-[20px] text-center" style={{ fontFamily: "Noto Sans TC, sans-serif" }}>
                            {item.quantity}
                          </span>
                          <button
                            onClick={() => updateQuantity(lineKey, item.quantity + 1)}
                            className="w-5 h-5 flex items-center justify-center text-gray-500 hover:text-brand hover:bg-blush rounded-sm transition-colors cursor-pointer"
                            aria-label="增加數量"
                          >
                            <span className="text-sm leading-none font-medium" aria-hidden="true">＋</span>
                          </button>
                        </div>
                        
                        <button
                          onClick={() => removeFromCart(lineKey)}
                          className="text-xs text-gray-500 hover:text-red-500 px-2 py-1 transition-colors cursor-pointer"
                          aria-label="移除商品"
                        >
                          刪除
                        </button>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>

        {/* 明細、優惠券、配送方式、發票：和商品一起捲動 */}
        {items.length > 0 && (
          <div className="border-t border-gray-200 px-6 py-4 bg-white space-y-3" data-testid="cart-footer">
            {firstOrderApplied && (
              <p data-testid="cart-first-order-note" className="border border-[#CCD9D3] bg-eucalyptus-tint p-3 text-[11px] leading-4 text-gray-700">
                <span className="font-semibold text-eucalyptus">首單免運</span>：限首次在 LUCISSI CARE 購物、每人一次，宅配與超商取貨皆適用，不與其他折扣碼併用。最終金額以結帳頁為準。
              </p>
            )}

            {/* 新會員首單免運快速領取／套用區塊（訪客模式或已滿額免運、已使用時不打擾） */}
            {LUCISSI_MEMBER_PERK_ENABLED &&
              !isGuestMode &&
              !isMemberPerkSpent(activeMemberPerk) &&
              !firstOrderApplied &&
              // 首單免運開放時不再於購物車推銷領碼；已領到的代碼仍可在這裡套用
              (!firstOrderOffer || isMemberPerkUsable(activeMemberPerk)) &&
              (!freeShippingDone || hasMemberPerkFreeShipping) && (
                <div
                  data-testid="cart-member-perk-banner"
                  className="border border-[#CCD9D3] bg-eucalyptus-tint p-3 text-xs space-y-2"
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-semibold text-eucalyptus">
                      {hasMemberPerkFreeShipping
                        ? `已套用會員首單免運（${selectedCouponCode}）`
                        : '新會員首單不限金額免運'}
                    </span>
                    {!user ? (
                      <button
                        type="button"
                        onClick={() => openAuthModal('claim')}
                        className="shrink-0 bg-eucalyptus px-2.5 py-1 text-white font-semibold hover:opacity-90 cursor-pointer"
                      >
                        登入領取
                      </button>
                    ) : hasMemberPerkFreeShipping ? (
                      <button
                        type="button"
                        onClick={() => {
                          setSelectedCouponCode('');
                          setPerkMessage('');
                        }}
                        className="shrink-0 text-gray-600 underline hover:text-gray-900 cursor-pointer"
                      >
                        取消
                      </button>
                    ) : (
                      <button
                        type="button"
                        disabled={isClaimingPerk}
                        onClick={() => void handleClaimAndApplyMemberPerk()}
                        className="shrink-0 bg-eucalyptus px-2.5 py-1 text-white font-semibold hover:opacity-90 disabled:opacity-60 cursor-pointer"
                      >
                        {isClaimingPerk
                          ? '處理中…'
                          : isMemberPerkUsable(activeMemberPerk)
                            ? '一鍵套用'
                            : '一鍵領取並套用'}
                      </button>
                    )}
                  </div>
                  <p className="text-[11px] leading-4 text-gray-700">
                    {!user
                      ? '超商取貨與宅配皆適用；登入後可在購物車直接領取套用。'
                      : hasMemberPerkFreeShipping
                        ? '已為您折抵本筆訂單預估運費，最終金額以結帳頁為準。'
                        : '本帳號首次購物適用，超商取貨與宅配皆可折抵運費。'}
                  </p>
                  {perkMessage && (
                    <p role="status" className="text-[11px] font-medium text-brand">
                      {perkMessage}
                    </p>
                  )}
                </div>
              )}

            {/* 湊免運推薦（尚未達免運門檻時，讓顧客不用離開購物車就能一鍵補齊差額） */}
            {upsellProducts.length > 0 && (
              <div
                data-testid="cart-upsell-section"
                className="border border-gray-200 bg-ivory p-3 space-y-2.5"
              >
                <div className="flex items-center justify-between text-xs">
                  <span className="font-bold text-brand">常一起帶・輕鬆湊免運</span>
                  <span className="text-[11px] text-gray-500">
                    還差 {formatTwd(freeShippingRemaining)}
                  </span>
                </div>
                <div className="space-y-2">
                  {upsellProducts.map((upsell) => (
                    <div
                      key={upsell.id}
                      className="flex items-center gap-2.5 border border-gray-200 bg-white p-2"
                    >
                      <img
                        src={shopifyImageUrl(upsell.image, 200)}
                        alt={upsell.name}
                        loading="lazy"
                        className="h-11 w-11 shrink-0 object-cover bg-gray-50"
                      />
                      <div className="min-w-0 flex-1">
                        <p className="text-xs font-medium text-gray-900 line-clamp-1">{upsell.name}</p>
                        <p className="text-xs font-bold text-brand mt-0.5">{formatTwd(upsell.price)}</p>
                      </div>
                      <button
                        type="button"
                        onClick={() => {
                          addToCart?.({
                            id: upsell.id,
                            variantId: upsell.variantId,
                            variantTitle: upsell.variantTitle,
                            name: upsell.name,
                            price: upsell.price,
                            originalPrice: upsell.originalPrice,
                            image: upsell.image,
                          });
                        }}
                        className="shrink-0 border border-brand px-2.5 py-1.5 text-xs font-semibold text-brand hover:bg-brand hover:text-white transition-colors cursor-pointer"
                      >
                        ＋加入
                      </button>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* Total */}
            <div className="py-2 space-y-1">
              <div className="flex items-center justify-between text-xs text-gray-600">
                <span>商品小計</span>
                <span>{formatTwd(totalPrice)}</span>
              </div>
              {selectedCouponCode && discountCalculation.amount > 0 && (
                <div className="flex items-center justify-between text-xs text-brand font-semibold">
                  <span>優惠折抵 ({selectedCouponCode})</span>
                  <span>-{formatTwd(discountCalculation.amount)}</span>
                </div>
              )}
              {selectedCouponCode && discountCalculation.amount > 0 && shippingWarning.willLoseFreeShipping && (
                <div className="flex items-start gap-1.5 text-[11px] text-amber-700 bg-amber-50 border border-amber-200 rounded-lg px-2.5 py-1.5 mt-1">
                  <i className="ri-error-warning-line mt-0.5 shrink-0"></i>
                  <span>折扣後金額低於{isPickupSelected ? '超商取貨' : '宅配'}免運門檻 {formatTwd(selectedFreeShippingThreshold)}，還差 {formatTwd(shippingWarning.amountStillNeeded)} 才能維持免運；實際運費以結帳頁計算結果為準。</span>
                </div>
              )}
              <div className="flex items-center justify-between text-xs text-gray-600" data-testid="cart-estimated-shipping">
                <span>預估運費</span>
                {cartEstimate.isFreeShipping ? (
                  <span className="font-semibold text-brand">免運</span>
                ) : (
                  <span>{formatTwd(cartEstimate.shippingFee)}</span>
                )}
              </div>
            </div>

            {/* 優惠券折抵區塊（訪客結帳不可使用會員優惠，改在訪客區塊提示登入） */}
            {!isGuestMode && (
            <div className="border-t border-gray-100 pt-3 pb-1">
              <button
                type="button"
                onClick={() => setIsCouponSectionOpen(!isCouponSectionOpen)}
                className="w-full flex items-center justify-between text-xs font-bold text-gray-800 hover:text-brand py-1 transition-colors cursor-pointer"
              >
                <span className="flex items-center gap-1.5">
                  <i className="ri-ticket-2-line text-brand text-sm"></i>
                  <span>選擇優惠券 / 輸入折扣碼</span>
                  {selectedCouponCode && (
                    <span className="px-2 py-0.5 rounded-sm bg-blush text-brand font-mono font-bold text-[11px]">
                      {selectedCouponCode}
                    </span>
                  )}
                </span>
                <i className={`ri-arrow-down-s-line text-base transition-transform ${isCouponSectionOpen ? 'rotate-180 text-brand' : 'text-gray-400'}`}></i>
              </button>

              {isCouponSectionOpen && (
                <div className="mt-3 space-y-3 p-3 bg-gray-50/80 rounded-xl border border-gray-200/70 text-xs">
                  {/* 手動輸入優惠碼 */}
                  <div className="flex gap-2">
                    <input
                      type="text"
                      placeholder="輸入折扣代碼"
                      value={manualCouponInput}
                      onChange={(e) => setManualCouponInput(e.target.value.toUpperCase())}
                      className="flex-1 px-3 py-1.5 rounded-lg border border-gray-300 text-xs font-mono uppercase bg-white focus:outline-hidden focus:border-brand"
                    />
                    <button
                      type="button"
                      onClick={() => {
                        if (!manualCouponInput.trim()) return;
                        // 首單免運由購物車自動判斷，手動輸入時只要取消其他折扣碼即可
                        setSelectedCouponCode(isFirstOrderCode(manualCouponInput) ? '' : manualCouponInput.trim());
                        setManualCouponInput('');
                      }}
                      className="px-3 py-1.5 bg-brand text-white rounded-lg font-semibold hover:bg-brand cursor-pointer"
                    >
                      套用
                    </button>
                  </div>

                  {/* 已套用之折扣碼指示 */}
                  {selectedCouponCode && (
                    <div className="flex items-center justify-between bg-blush p-2.5 rounded-lg border border-blush text-brand">
                      <div className="flex items-center gap-2">
                        <i className="ri-checkbox-circle-fill text-brand"></i>
                        <span>已套用：<strong className="font-mono">{selectedCouponCode}</strong></span>
                      </div>
                      <button
                        type="button"
                        onClick={() => setSelectedCouponCode('')}
                        className="text-gray-400 hover:text-red-500 font-bold px-1 cursor-pointer"
                        title="取消套用"
                      >
                        ✕
                      </button>
                    </div>
                  )}

                  {/* 會員已歸戶優惠券列表 */}
                  {user ? (
                    userCoupons.length > 0 ? (
                      <div className="space-y-2 pt-1 border-t border-gray-200/60">
                        <p className="text-[11px] font-semibold text-gray-600">您的可用優惠券：</p>
                        <div className="max-h-40 overflow-y-auto space-y-2 pr-1">
                          {userCoupons.map((c) => {
                            const isSelected = selectedCouponCode === c.coupon_code;
                            const isEligible = !c.promotion || totalPrice >= c.promotion.min_spend;

                            return (
                              <div
                                key={c.id}
                                onClick={() => {
                                  if (!isEligible) return;
                                  setSelectedCouponCode(isSelected ? '' : c.coupon_code);
                                }}
                                className={`p-2 rounded-lg border transition-all cursor-pointer flex items-center justify-between ${
                                  isSelected
                                    ? 'bg-blush/70 border-brand text-teal-950 font-medium'
                                    : isEligible
                                    ? 'bg-white border-gray-200 hover:border-mauve text-gray-800'
                                    : 'bg-gray-100 border-gray-200 text-gray-400 opacity-60 cursor-not-allowed'
                                }`}
                              >
                                <div>
                                  <div className="flex items-center gap-1.5">
                                    <span className="font-bold">{c.promotion?.title || c.coupon_code}</span>
                                    <span className="font-mono text-[10px] text-gray-500">({c.coupon_code})</span>
                                  </div>
                                  <p className="text-[10px] text-gray-500 mt-0.5">
                                    {c.promotion?.min_spend
                                      ? `滿 NT$ ${c.promotion.min_spend.toLocaleString()} 可用`
                                      : '無門檻'}
                                    {!isEligible && c.promotion && (
                                      <span className="text-red-500 ml-1 font-semibold">
                                        (差 NT$ {(c.promotion.min_spend - totalPrice).toLocaleString()})
                                      </span>
                                    )}
                                  </p>
                                </div>
                                <button
                                  type="button"
                                  disabled={!isEligible}
                                  className={`text-[11px] px-2 py-1 rounded font-semibold ${
                                    isSelected
                                      ? 'bg-brand text-white'
                                      : isEligible
                                      ? 'bg-gray-100 text-gray-700 hover:bg-blush hover:text-brand'
                                      : 'bg-gray-200 text-gray-400'
                                  }`}
                                >
                                  {isSelected ? '已選用' : '選用'}
                                </button>
                              </div>
                            );
                          })}
                        </div>
                      </div>
                    ) : (
                      <div className="pt-2 border-t border-gray-200/60 text-center py-2">
                        <p className="text-gray-500 text-[11px]">目前尚無可用的優惠券</p>
                        <a
                          href="/promotion"
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-block mt-1 text-brand font-bold hover:underline text-[11px]"
                        >
                          前往優惠專區領取 →
                        </a>
                      </div>
                    )
                  ) : (
                    <div className="pt-2 border-t border-gray-200/60 text-center py-2">
                      <p className="text-gray-500 text-[11px]">登入會員可自動載入已領取的專屬折價券</p>
                      <button
                        type="button"
                        onClick={() => openAuthModal('browse')}
                        className="inline-block mt-1 text-brand font-bold hover:underline text-[11px] cursor-pointer"
                      >
                        立即登入 →
                      </button>
                    </div>
                  )}
                </div>
              )}
            </div>
            )}

            <PickupPointSelector
              method={isPickupSelected ? 'pickup' : 'home'}
              pickupPoint={pickupPoint}
              shippingMethods={shippingMethods}
              homeMethod={selectedHomeMethod.id}
              homeFree={homeShipsFree}
              pickupFree={pickupShipsFree}
              onMethodChange={handleDeliveryMethodChange}
              onHomeMethodChange={handleHomeMethodChange}
              onPickupPointChange={handlePickupPointChange}
            />

            {/* Invoice Form */}
            <div className="space-y-3 pt-4 pb-2 border-t border-gray-100">
              {/* 預設收合成一行摘要；多數人使用預設值，需要時再展開修改 */}
              <div className="flex items-center justify-between gap-3">
                <h3 className="text-sm text-gray-700" style={{ fontFamily: "Noto Sans TC, sans-serif" }}>
                  <span className="font-bold text-gray-900">發票：</span>{describeInvoicePreference(invoicePreference)}
                </h3>
                <button
                  type="button"
                  onClick={() => setIsInvoiceOpen((open) => !open)}
                  aria-expanded={isInvoiceOpen}
                  aria-controls="drawer-invoice-fields"
                  className="shrink-0 min-h-[44px] px-2 text-sm font-semibold text-brand hover:underline"
                >
                  {isInvoiceOpen ? '收合' : '修改'}
                </button>
              </div>

              {isInvoiceOpen && (
              <div className="space-y-3" id="drawer-invoice-fields">
                <div>
                  <label htmlFor="drawer-invoice-kind" className="block text-xs font-semibold text-gray-700 mb-1">發票類型</label>
                  <select
                    id="drawer-invoice-kind"
                    value={invoicePreference.kind}
                    onChange={(e) =>
                      setInvoicePreference(
                        e.target.value === 'company'
                          ? {
                              kind: 'company',
                              notificationEmail: invoicePreference.notificationEmail,
                              buyerName: '',
                              taxId: '',
                            }
                          : {
                              ...defaultInvoicePreference,
                              notificationEmail: invoicePreference.notificationEmail,
                            }
                      )
                    }
                    className="w-full h-10 px-3 rounded-lg border border-gray-300 text-sm bg-white focus:outline-hidden focus:border-brand transition-colors"
                  >
                    <option value="personal">個人電子發票</option>
                    <option value="company">公司統編發票 (三聯)</option>
                  </select>
                </div>

                <div>
                  <label htmlFor="drawer-invoice-email" className="block text-xs font-semibold text-gray-700 mb-1">通知 Email (選填)</label>
                  <input
                    id="drawer-invoice-email"
                    type="email"
                    autoComplete="email"
                    value={invoicePreference.notificationEmail}
                    onChange={(e) =>
                      setInvoicePreference({
                        ...invoicePreference,
                        notificationEmail: e.target.value,
                      })
                    }
                    placeholder="name@example.com"
                    className="w-full h-10 px-3 rounded-lg border border-gray-300 text-sm focus:outline-hidden focus:border-brand transition-colors"
                  />
                </div>

                {invoicePreference.kind === 'personal' ? (
                  <>
                    <div>
                      <label htmlFor="drawer-invoice-carrier" className="block text-xs font-semibold text-gray-700 mb-1">載具 / 捐贈</label>
                      <select
                        id="drawer-invoice-carrier"
                        value={invoicePreference.carrier}
                        onChange={(e) =>
                          setInvoicePreference({
                            ...invoicePreference,
                            carrier: e.target.value as 'none' | 'mobile' | 'amego-email' | 'donation',
                            carrierId: '',
                          })
                        }
                        className="w-full h-10 px-3 rounded-lg border border-gray-300 text-sm bg-white focus:outline-hidden focus:border-brand transition-colors"
                      >
                        <option value="none">Email 載具（發票通知寄到 Email）</option>
                        <option value="mobile">手機條碼載具</option>
                        <option value="donation">社福團體捐贈碼</option>
                      </select>
                    </div>
                    {invoicePreference.carrier !== 'none' && (
                      <div>
                        <label htmlFor="drawer-invoice-carrier-id" className="block text-xs font-semibold text-gray-700 mb-1">
                          {invoicePreference.carrier === 'mobile' ? '手機條碼' : invoicePreference.carrier === 'donation' ? '捐贈碼' : '載具 Email'}
                        </label>
                        <input
                          id="drawer-invoice-carrier-id"
                          type="text"
                          required
                          value={invoicePreference.carrierId}
                          onChange={(e) =>
                            setInvoicePreference({
                              ...invoicePreference,
                              carrierId: e.target.value,
                            })
                          }
                          placeholder={
                            invoicePreference.carrier === 'mobile'
                              ? '/1234567 (手機條碼)'
                              : invoicePreference.carrier === 'donation'
                                ? '捐贈碼'
                                : '載具接收 Email'
                          }
                          className="w-full h-10 px-3 rounded-lg border border-gray-300 text-sm focus:outline-hidden focus:border-brand font-mono transition-colors"
                        />
                      </div>
                    )}
                  </>
                ) : (
                  <div className="grid grid-cols-2 gap-3">
                    <div>
                      <label htmlFor="drawer-invoice-tax-id" className="block text-xs font-semibold text-gray-700 mb-1">統一編號</label>
                      <input
                        id="drawer-invoice-tax-id"
                        type="text"
                        inputMode="numeric"
                        maxLength={8}
                        required
                        value={invoicePreference.taxId}
                        onChange={(e) =>
                          setInvoicePreference({
                            ...invoicePreference,
                            taxId: e.target.value,
                          })
                        }
                        placeholder="8 碼數字"
                        className="w-full h-10 px-3 rounded-lg border border-gray-300 text-sm focus:outline-hidden focus:border-brand font-mono transition-colors"
                      />
                    </div>
                    <div>
                      <label htmlFor="drawer-invoice-buyer-name" className="block text-xs font-semibold text-gray-700 mb-1">公司抬頭</label>
                      <input
                        id="drawer-invoice-buyer-name"
                        type="text"
                        maxLength={60}
                        required
                        value={invoicePreference.buyerName}
                        onChange={(e) =>
                          setInvoicePreference({
                            ...invoicePreference,
                            buyerName: e.target.value,
                          })
                        }
                        placeholder="完整公司名稱"
                        className="w-full h-10 px-3 rounded-lg border border-gray-300 text-sm focus:outline-hidden focus:border-brand transition-colors"
                      />
                    </div>
                  </div>
                )}
              </div>
              )}
              {isInvoiceOpen && (
                <p className="text-xs text-gray-500 leading-relaxed">
                  發票資訊僅用於開立電子發票，並依<Link to="/privacy" onClick={() => setIsCartOpen(false)} className="underline hover:text-gray-700">隱私權政策</Link>保護。
                </p>
              )}
            </div>

            {items.some((item) => isSealedCareProduct(item.name)) && (
              <p className="text-xs leading-5 text-gray-600" data-testid="sealed-care-cart-notice">
                {SEALED_CARE_CART_NOTICE}
                <Link to="/return-policy" onClick={() => setIsCartOpen(false)} className="ml-1 text-brand underline underline-offset-2">退換貨說明</Link>
              </p>
            )}

            {/* 訪客結帳展開後的 Email 與安全驗證較高，放在捲動區最後；其他情況的結帳按鈕在底部列 */}
            {isGuestMode && checkoutActions}

            <ul className="space-y-1 text-[11px] leading-5 text-gray-500" data-testid="cart-service-notes">
              <li>下一步填寫收件資料與付款，最終金額以結帳頁為準。</li>
              <li>{PAYMENT_METHODS_SHORT}</li>
              <li>{DISPATCH_PROMISE.replace(/（例如.*）$/, '')}。</li>
            </ul>

            {/* 清空購物車與主按鈕保持距離，並需再次確認，避免手機誤觸 */}
            <div className="flex items-center justify-center gap-3 pt-6 text-xs text-gray-500">
              {isConfirmingClear ? (
                <>
                  <span>確定要移除全部商品？</span>
                  <button
                    type="button"
                    onClick={() => { clearCart(); setIsConfirmingClear(false); }}
                    className="min-h-[44px] px-2 font-semibold text-red-700 hover:underline"
                  >
                    確定清空
                  </button>
                  <button
                    type="button"
                    onClick={() => setIsConfirmingClear(false)}
                    className="min-h-[44px] px-2 hover:underline"
                  >
                    取消
                  </button>
                </>
              ) : (
                <button
                  type="button"
                  onClick={() => setIsConfirmingClear(true)}
                  className="min-h-[44px] px-2 hover:text-gray-700 hover:underline"
                >
                  清空購物車
                </button>
              )}
            </div>
          </div>
        )}
        </div>

        {/* 底部列：預估總計與結帳按鈕固定可見 */}
        {items.length > 0 && (
          <div
            className="shrink-0 border-t border-gray-200 bg-white px-6 pt-3 pb-[max(0.75rem,env(safe-area-inset-bottom))] space-y-2.5 shadow-[0_-4px_12px_rgba(0,0,0,0.04)]"
            data-testid="cart-checkout-bar"
          >
            <div className="flex items-center justify-between">
              <div>
                <span className="text-sm text-gray-900 font-bold" style={{ fontFamily: "Noto Sans TC, sans-serif" }}>
                  預估總計
                </span>
                <p className="text-[10px] text-gray-500">運費與最終金額以結帳頁為準</p>
              </div>
              <span className="text-xl font-bold text-brand" data-testid="cart-estimated-total" style={{ fontFamily: "Noto Sans TC, sans-serif" }}>
                {formatTwd(cartEstimate.estimatedTotal)}
              </span>
            </div>
            {!isGuestMode && checkoutActions}
          </div>
        )}
      </div>
      <AuthModal
        isOpen={isAuthModalOpen}
        onClose={() => setIsAuthModalOpen(false)}
        onAuthenticated={handleAuthenticated}
        purpose="checkout"
      />

      {/* 完善手機號碼輕量彈窗 (結帳前防呆) */}
      {isPhoneModalOpen && (
        <div className="fixed inset-0 z-60 flex items-center justify-center bg-black/50 p-4">
          <div className="w-full max-w-md border border-gray-200 bg-white p-6">
            <div className="flex items-center justify-between pb-3 border-b border-gray-100">
              <div className="flex items-center space-x-2.5">
                <div className="flex h-9 w-9 items-center justify-center bg-blush text-brand text-lg">
                  <i className="ri-smartphone-line" aria-hidden="true"></i>
                </div>
                <div>
                  <h3 className="text-base font-bold text-gray-900">完善配送聯絡手機</h3>
                  <p className="text-xs text-gray-500">僅需填寫一次，保障配送與取件通知</p>
                </div>
              </div>
              <button
                type="button"
                aria-label="關閉手機號碼設定"
                onClick={() => setIsPhoneModalOpen(false)}
                className="p-1 text-gray-400 hover:bg-gray-100 hover:text-gray-600 transition-colors cursor-pointer"
              >
                <i className="ri-close-line text-lg" aria-hidden="true"></i>
              </button>
            </div>

            <form onSubmit={handleSavePhoneAndCheckout} className="mt-4 space-y-4">
              <div className="bg-ivory border border-gray-200 p-3.5 text-xs text-gray-600 space-y-1">
                <p className="font-semibold text-gray-800 flex items-center gap-1.5">
                  <i className="ri-truck-line text-brand" aria-hidden="true"></i>
                  <span>為什麼需要填寫手機號碼？</span>
                </p>
                <p className="text-gray-500 leading-relaxed">
                  配送與超商取件通知皆需要正確的台灣手機號碼，之後結帳會自動帶入。
                </p>
              </div>

              <div>
                <label className="block text-xs font-semibold text-gray-700 mb-1">
                  台灣手機號碼 <span className="text-red-500">*</span>
                </label>
                <input
                  type="tel"
                  required
                  autoFocus
                  placeholder="請輸入 10 碼手機（例：0912345678）"
                  value={phoneNumberInput}
                  onChange={(e) => {
                    setPhoneNumberInput(e.target.value);
                    if (phoneError) setPhoneError('');
                  }}
                  className="w-full border border-gray-300 px-3.5 py-2.5 text-sm focus:border-brand focus:ring-1 focus:ring-brand focus:outline-hidden"
                />
                {phoneError && (
                  <p className="mt-1.5 text-xs text-red-600 flex items-center gap-1">
                    <i className="ri-error-warning-line" aria-hidden="true"></i>
                    <span>{phoneError}</span>
                  </p>
                )}
              </div>

              <div className="pt-2 flex items-center justify-end space-x-3">
                <button
                  type="button"
                  onClick={() => setIsPhoneModalOpen(false)}
                  disabled={isSavingPhone}
                  className="px-4 py-2 text-xs font-medium text-gray-600 hover:bg-gray-100 transition-colors cursor-pointer"
                >
                  稍後填寫
                </button>
                <button
                  type="submit"
                  disabled={isSavingPhone}
                  className="bg-brand px-5 py-2.5 text-xs font-semibold text-white hover:bg-brand-ink disabled:opacity-50 transition-colors cursor-pointer flex items-center gap-1.5"
                >
                  {isSavingPhone ? (
                    <>
                      <div className="h-3.5 w-3.5 border-2 border-white border-t-transparent rounded-full animate-spin" />
                      <span>儲存中...</span>
                    </>
                  ) : (
                    <span>儲存並前往結帳 →</span>
                  )}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </>
  );
}
