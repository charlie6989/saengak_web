import React, { useState, useEffect, useCallback } from 'react';
import { siteContent } from '../../content/site';
import { supabase, isSupabaseConfigured } from '../../lib/supabase';
import { captureExceptionSafe } from '../../lib/sentry';
import { DEFAULT_FREE_SHIPPING_THRESHOLD, DEFAULT_PICKUP_FREE_SHIPPING_THRESHOLD, DEFAULT_SHIPPING_FEE } from '../../domain/shipping';
import { useAuth } from '../../contexts/AuthContext';

interface OperationalSettings {
  freeShippingThreshold: number;
  pickupFreeShippingThreshold: number;
  defaultShippingFee: number;
  lowStockThreshold: number;
  maintenanceMode: boolean;
  contactEmail: string;
  supportPhone: string;
  allowProductQa: boolean;
  lineOaUrl: string;
}

const DEFAULT_SETTINGS: OperationalSettings = {
  freeShippingThreshold: DEFAULT_FREE_SHIPPING_THRESHOLD,
  pickupFreeShippingThreshold: DEFAULT_PICKUP_FREE_SHIPPING_THRESHOLD,
  defaultShippingFee: DEFAULT_SHIPPING_FEE,
  lowStockThreshold: 5,
  maintenanceMode: false,
  contactEmail: 'service@lucissi.com',
  supportPhone: '尚待營運確認',
  allowProductQa: true,
  lineOaUrl: siteContent.lineAddFriendUrl,
};

// 對應 public.site_settings 表之 key（見 supabase/migrations/20260820000002、20260822000001）
const SETTINGS_KEY_MAP: Record<keyof OperationalSettings, string> = {
  freeShippingThreshold: 'free_shipping_threshold',
  pickupFreeShippingThreshold: 'pickup_free_shipping_threshold',
  defaultShippingFee: 'default_shipping_fee',
  lowStockThreshold: 'low_stock_threshold',
  maintenanceMode: 'maintenance_mode',
  contactEmail: 'contact_email',
  supportPhone: 'support_phone',
  allowProductQa: 'allow_product_qa',
  lineOaUrl: 'line_oa_url',
};

const SETTINGS_FIELDS = Object.keys(SETTINGS_KEY_MAP) as Array<keyof OperationalSettings>;

/**
 * 儲存前檢查超商取貨免運門檻。前台（fetchStorePickupSettings、resolveShippingMethods）把 0 或無效值
 * 當作沒有設定、改用程式預設值 NT$699，所以這裡也不接受 0、空白與小數，避免後台顯示與前台不一致。
 */
export function validatePickupFreeShippingThreshold(
  settings: Pick<OperationalSettings, 'freeShippingThreshold' | 'pickupFreeShippingThreshold'>,
): string {
  const pickup = settings.pickupFreeShippingThreshold;
  if (!Number.isInteger(pickup) || pickup <= 0) return '超商取貨免運門檻須為大於 0 的整數。';
  if (pickup > settings.freeShippingThreshold) return '超商取貨免運門檻不能高於宅配免運門檻。';
  return '';
}

export const SiteSettings: React.FC = () => {
  const { user } = useAuth();
  const [settings, setSettings] = useState<OperationalSettings>(DEFAULT_SETTINGS);
  const [isLoading, setIsLoading] = useState<boolean>(true);
  const [isSaving, setIsSaving] = useState<boolean>(false);
  const [savedMessage, setSavedMessage] = useState<string>('');
  const [errorMessage, setErrorMessage] = useState<string>('');

  const fetchSettings = useCallback(async () => {
    setIsLoading(true);
    if (!isSupabaseConfigured) {
      setIsLoading(false);
      return;
    }

    try {
      const { data, error } = await supabase
        .from('site_settings')
        .select('key, value')
        .in('key', Object.values(SETTINGS_KEY_MAP));

      if (error) {
        captureExceptionSafe(error, { source: 'AdminSiteSettings.fetchSettings' });
      } else if (data) {
        setSettings((prev) => {
          const next = { ...prev };
          for (const row of data) {
            const field = SETTINGS_FIELDS.find((f) => SETTINGS_KEY_MAP[f] === row.key);
            if (field) {
              next[field] = row.value;
            }
          }
          return next;
        });
      }
    } catch (err) {
      captureExceptionSafe(err, { source: 'AdminSiteSettings.fetchSettings.catch' });
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchSettings();
  }, [fetchSettings]);

  const handleChange = (field: keyof OperationalSettings, value: OperationalSettings[keyof OperationalSettings]) => {
    setSettings((prev) => ({
      ...prev,
      [field]: value,
    }));
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMessage('');

    if (!isSupabaseConfigured) {
      setErrorMessage('尚未連接 Supabase（本機開發環境缺少金鑰），無法寫入營運參數。');
      return;
    }

    const thresholdError = validatePickupFreeShippingThreshold(settings);
    if (thresholdError) {
      setErrorMessage(thresholdError);
      return;
    }

    setIsSaving(true);
    try {
      const results = await Promise.all(
        SETTINGS_FIELDS.map((field) =>
          supabase
            .from('site_settings')
            .update({ value: settings[field], updated_by: user?.id })
            .eq('key', SETTINGS_KEY_MAP[field])
        )
      );

      const failed = results.find((result) => result.error);
      if (failed?.error) {
        captureExceptionSafe(failed.error, { source: 'AdminSiteSettings.handleSubmit' });
        setErrorMessage('儲存失敗：請確認目前帳號的 app_metadata.role 為 admin，且 RLS 政策允許寫入。');
        return;
      }

      setSavedMessage('全域營運參數已成功寫入 site_settings 資料表。');
      setTimeout(() => setSavedMessage(''), 4000);
    } catch (err) {
      captureExceptionSafe(err, { source: 'AdminSiteSettings.handleSubmit.catch' });
      setErrorMessage('儲存失敗，請稍後再試一次。');
    } finally {
      setIsSaving(false);
    }
  };

  return (
    <div className="space-y-6">
      {/* 標題 */}
      <div>
        <h1 className="text-2xl font-bold text-gray-900">全域營運參數與安全設定</h1>
        <p className="mt-1 text-sm text-gray-500">
          管理全站運費門檻、低庫存預警、客服聯絡資訊與維護模式；資料直接讀寫 Supabase <code>site_settings</code>。
        </p>
      </div>

      {/* 資安防護準則提示 */}
      <div className="rounded-xl border border-amber-200 bg-amber-50/80 p-4 text-xs text-amber-900 leading-5">
        <div className="flex items-start space-x-3">
          <span className="text-lg">⚙️</span>
          <div className="space-y-1">
            <p className="font-semibold text-sm text-amber-950">
              安全不變量與防護邊界 (MAIN_SPECIFICATION.md §5.2)：
            </p>
            <p>
              1. <strong>結帳交易已由 Shopify Checkout 全權處理</strong>（TapPay 以 Shopify Payment App 身分於 Shopify 頁面內扣款），本頁不再管理結帳釋出開關，僅管理免運門檻、庫存警示、客服資訊與全站維護模式等營運參數。<br />
              2. <strong>後端強制驗證</strong>：本頁所有寫入皆直接送往 Supabase，由 RLS 政策要求 <code>app_metadata.role = 'admin'</code> 之 JWT 方可成功寫入，前端表單本身不具備任何繞過能力。
            </p>
          </div>
        </div>
      </div>

      {savedMessage && (
        <div className="rounded-xl border border-blush bg-blush p-4 text-xs font-semibold text-brand">
          ✓ {savedMessage}
        </div>
      )}

      {errorMessage && (
        <div className="rounded-xl border border-red-200 bg-red-50 p-4 text-xs font-semibold text-red-800">
          ✕ {errorMessage}
        </div>
      )}

      <form onSubmit={handleSubmit} className="space-y-6">
          {/* 1. 金物流與運費參數 */}
          <div className="rounded-xl border border-gray-200 bg-white p-6">
            <h2 className="text-base font-bold text-gray-900 border-b border-gray-100 pb-3">
              🚚 物流與運費規則設定
            </h2>
            <div className="mt-4 grid gap-6 sm:grid-cols-2">
              <div>
                <label className="block text-xs font-semibold text-gray-700">
                  宅配免運門檻 (TWD)
                </label>
                <div className="mt-1 relative rounded-md">
                  <span className="absolute inset-y-0 left-0 pl-3 flex items-center text-gray-500 text-xs">
                    NT$
                  </span>
                  <input
                    type="number"
                    min="0"
                    step="50"
                    value={settings.freeShippingThreshold}
                    onChange={(e) => handleChange('freeShippingThreshold', Number(e.target.value))}
                    className="w-full pl-10 pr-3 py-2 text-xs border border-gray-300 rounded-lg focus:border-brand focus:outline-hidden"
                  />
                </div>
                <p className="mt-1 text-[11px] text-gray-500">
                  黑貓宅配、順豐宅配的免運門檻。須與 Shopify 兩個宅配運費的免運條件一致。
                </p>
              </div>

              <div>
                <label className="block text-xs font-semibold text-gray-700">
                  超商取貨免運門檻 (TWD)
                </label>
                <div className="mt-1 relative rounded-md">
                  <span className="absolute inset-y-0 left-0 pl-3 flex items-center text-gray-500 text-xs">
                    NT$
                  </span>
                  <input
                    type="number"
                    min="1"
                    step="1"
                    required
                    value={settings.pickupFreeShippingThreshold}
                    onChange={(e) => handleChange('pickupFreeShippingThreshold', Number(e.target.value))}
                    className="w-full pl-10 pr-3 py-2 text-xs border border-gray-300 rounded-lg focus:border-brand focus:outline-hidden"
                  />
                </div>
                <p className="mt-1 text-[11px] text-gray-500">
                  7-11取貨、全家取貨、萊爾富取貨的免運門檻，不能高於宅配門檻。須與 Shopify 三個超商運費的免運條件一致；頂部公告列用程式預設值，改這裡時也要改程式。
                </p>
              </div>

              <div>
                <label className="block text-xs font-semibold text-gray-700">
                  基本預設運費 (TWD)
                </label>
                <div className="mt-1 relative rounded-md">
                  <span className="absolute inset-y-0 left-0 pl-3 flex items-center text-gray-500 text-xs">
                    NT$
                  </span>
                  <input
                    type="number"
                    min="0"
                    step="10"
                    value={settings.defaultShippingFee}
                    onChange={(e) => handleChange('defaultShippingFee', Number(e.target.value))}
                    className="w-full pl-10 pr-3 py-2 text-xs border border-gray-300 rounded-lg focus:border-brand focus:outline-hidden"
                  />
                </div>
                <p className="mt-1 text-[11px] text-gray-500">
                  未達免運門檻時的宅配運費（目前為黑貓宅急便常溫宅配，須與 Shopify 運費設定一致）。
                </p>
              </div>

              <div>
                <label className="block text-xs font-semibold text-gray-700">
                  庫存低量預警閥值
                </label>
                <input
                  type="number"
                  min="1"
                  max="50"
                  value={settings.lowStockThreshold}
                  onChange={(e) => handleChange('lowStockThreshold', Number(e.target.value))}
                  className="mt-1 w-full px-3 py-2 text-xs border border-gray-300 rounded-lg focus:border-brand focus:outline-hidden"
                />
                <p className="mt-1 text-[11px] text-gray-500">
                  當單一 Variant 可售庫存低於此數值時，於商品看板標註警示。
                </p>
              </div>
            </div>
          </div>

          {/* 2. 客服聯絡資訊 */}
          <div className="rounded-xl border border-gray-200 bg-white p-6">
            <h2 className="text-base font-bold text-gray-900 border-b border-gray-100 pb-3">
              📞 客服聯絡資訊
            </h2>
            <div className="mt-4 grid gap-6 sm:grid-cols-2">
              <div>
                <label className="block text-xs font-semibold text-gray-700">客服聯絡信箱</label>
                <input
                  type="email"
                  value={settings.contactEmail}
                  onChange={(e) => handleChange('contactEmail', e.target.value)}
                  className="mt-1 w-full px-3 py-2 text-xs border border-gray-300 rounded-lg focus:border-brand focus:outline-hidden"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-gray-700">客服聯絡電話</label>
                <input
                  type="text"
                  value={settings.supportPhone}
                  onChange={(e) => handleChange('supportPhone', e.target.value)}
                  className="mt-1 w-full px-3 py-2 text-xs border border-gray-300 rounded-lg focus:border-brand focus:outline-hidden"
                />
              </div>
            </div>
          </div>

          {/* 3. 商品問答與即時客服設定 */}
          <div className="rounded-xl border border-gray-200 bg-white p-6">
            <h2 className="text-base font-bold text-gray-900 border-b border-gray-100 pb-3">
              💬 商品問答與即時客服設定
            </h2>
            <div className="mt-4 space-y-4">
              {/* 前台商品問答表單開放開關 */}
              <div className="flex items-center justify-between rounded-lg border border-gray-100 p-4 bg-gray-50/50">
                <div>
                  <div className="text-xs font-bold text-gray-900">開放前台商品問答表單 (allow_product_qa)</div>
                  <div className="text-[11px] text-gray-500">
                    開啟後，前台商品詳情頁將開放顧客提出商品相關問題與客服諮詢；關閉時則隱藏發問表單。
                  </div>
                </div>
                <label className="relative inline-flex items-center cursor-pointer">
                  <input
                    type="checkbox"
                    checked={settings.allowProductQa}
                    onChange={(e) => handleChange('allowProductQa', e.target.checked)}
                    className="sr-only peer"
                  />
                  <div className="w-11 h-6 bg-gray-200 peer-focus:outline-hidden rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-gray-300 after:border after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-brand"></div>
                </label>
              </div>

              {/* 官方 LINE 客服連結 */}
              <div>
                <label className="block text-xs font-semibold text-gray-700">
                  官方 LINE 客服連結 (line_oa_url)
                </label>
                <input
                  type="url"
                  value={settings.lineOaUrl}
                  onChange={(e) => handleChange('lineOaUrl', e.target.value)}
                  placeholder={siteContent.lineAddFriendUrl}
                  className="mt-1 w-full px-3 py-2 text-xs border border-gray-300 rounded-lg focus:border-brand focus:outline-hidden font-mono"
                />
                <p className="mt-1 text-[11px] text-gray-500">
                  前台商品頁、客服中心與頁尾導引之官方 LINE OA 連結網址。
                </p>
              </div>
            </div>
          </div>

          {/* 4. 全站防護與維護模式 */}
          <div className="rounded-xl border border-gray-200 bg-white p-6">
            <h2 className="text-base font-bold text-gray-900 border-b border-gray-100 pb-3">
              🔒 全站防護與維護模式
            </h2>
            <div className="mt-4 space-y-4">
              {/* 全站維護模式 */}
              <div className="flex items-center justify-between rounded-lg border border-gray-100 p-4 bg-gray-50/50">
                <div>
                  <div className="text-xs font-bold text-gray-900">全站緊急維護模式 (Maintenance Mode)</div>
                  <div className="text-[11px] text-gray-500">
                    開啟後前台將暫停所有展示與 API 存取，僅允許授權 Admin 登入查驗。
                  </div>
                </div>
                <label className="relative inline-flex items-center cursor-pointer">
                  <input
                    type="checkbox"
                    checked={settings.maintenanceMode}
                    onChange={(e) => handleChange('maintenanceMode', e.target.checked)}
                    className="sr-only peer"
                  />
                  <div className="w-11 h-6 bg-gray-200 peer-focus:outline-hidden rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-gray-300 after:border after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-amber-600"></div>
                </label>
              </div>

              {/* 測試存取閘門（唯讀狀態徽章：由 middleware.js 控制，非本表可寫欄位） */}
              <div className="flex items-center justify-between rounded-lg border border-gray-100 p-4 bg-gray-50/50">
                <div>
                  <div className="text-xs font-bold text-gray-900">
                    預覽部署測試閘門 (Preview Test Access Gate)
                  </div>
                  <div className="text-[11px] text-gray-500">
                    正式站已公開；管理員頁面仍由 Supabase Auth 與角色權限保護，不使用舊版全站測試通行碼。
                  </div>
                </div>
                <span className="rounded-md bg-blush px-2.5 py-1 text-xs font-semibold text-brand">
                  已啟用保護
                </span>
              </div>
            </div>
          </div>

          {/* 4. 品牌法定主檔常數對照 */}
          <div className="rounded-xl border border-gray-200 bg-white p-6">
            <h2 className="text-base font-bold text-gray-900 border-b border-gray-100 pb-3">
              🏢 品牌與法定註冊主檔 (唯讀常數 - src/content/site.ts)
            </h2>
            <div className="mt-4 grid gap-4 sm:grid-cols-2 text-xs">
              <div className="rounded-lg border border-gray-100 p-3 bg-gray-50/40">
                <span className="text-gray-500">品牌名稱：</span>
                <span className="font-semibold text-gray-900 ml-1">{siteContent.brandName}</span>
              </div>
              <div className="rounded-lg border border-gray-100 p-3 bg-gray-50/40">
                <span className="text-gray-500">公司登記名稱：</span>
                <span className="font-semibold text-gray-900 ml-1">{siteContent.legalName}</span>
              </div>
              <div className="rounded-lg border border-gray-100 p-3 bg-gray-50/40">
                <span className="text-gray-500">統一編號：</span>
                <span className="font-semibold text-gray-900 ml-1">{siteContent.taxId}</span>
              </div>
              <div className="rounded-lg border border-gray-100 p-3 bg-gray-50/40">
                <span className="text-gray-500">登記地址：</span>
                <span className="font-semibold text-gray-900 ml-1">{siteContent.registeredAddress}</span>
              </div>
            </div>
          </div>

          {/* 儲存按鈕 */}
          <div className="flex items-center justify-end space-x-3">
            {isLoading && (
              <span className="text-[11px] text-gray-500">正在同步 site_settings 最新數值...</span>
            )}
            <button
              type="submit"
              disabled={isSaving || isLoading}
              className="rounded-lg bg-brand px-6 py-2.5 text-xs font-semibold text-white hover:bg-brand-ink transition-colors cursor-pointer disabled:cursor-not-allowed disabled:opacity-60"
            >
              {isSaving ? '儲存中...' : '儲存營運參數'}
            </button>
          </div>
        </form>
    </div>
  );
};

export default SiteSettings;
