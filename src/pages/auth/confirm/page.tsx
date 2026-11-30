
import { useState, useEffect } from 'react';
import { supabase } from '../../../lib/supabase';
import { queueAuthEvent } from '../../../lib/funnelEvents';
import { useNavigate, useSearchParams } from 'react-router-dom';

export default function AuthConfirmPage() {
  const [loading, setLoading] = useState(true);
  const [message, setMessage] = useState('');
  const [isSuccess, setIsSuccess] = useState(false);
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  // 從結帳流程來的回首頁，其餘到歡迎頁；倒數文字與「立即前往」按鈕共用同一個目的地
  const fromCheckout = searchParams.get('from') === 'checkout';
  const destination = fromCheckout ? '/' : '/welcome';
  const destinationLabel = fromCheckout ? '首頁' : '會員歡迎頁';

  useEffect(() => {
    let redirectTimer: number | undefined;

    const handleAuthConfirm = async () => {
      try {
        // 1. 檢查 URL Query 或 Hash 是否包含第三方 OAuth 錯誤訊息
        const hashParams = new URLSearchParams(window.location.hash.startsWith('#') ? window.location.hash.slice(1) : window.location.hash);
        const errorDesc = searchParams.get('error_description') || hashParams.get('error_description');
        const errorMsg = searchParams.get('error') || hashParams.get('error');

        if (errorMsg || errorDesc) {
          console.error('Auth confirmation redirect error:', errorMsg, errorDesc);
          // 技術細節只留在 console；顧客看到的是中性說明
          setMessage('登入暫時無法完成，請稍後再試或改用電子郵件登入。');
          setLoading(false);
          return;
        }

        // 2. PKCE code 交換或取得 Session
        const code = searchParams.get('code');
        const result = code
          ? await supabase.auth.exchangeCodeForSession(code)
          : await supabase.auth.getSession();
        const { data, error } = result;
        
        if (error) {
          console.error('Auth confirmation error:', error);
          setMessage('驗證連結無效或已過期，請重新登入');
          setLoading(false);
          return;
        }

        if (data.session) {
          // 同步第三方（Facebook / Google 等）使用者資料至 public.profiles
          const authUser = data.session.user;
          if (authUser?.id) {
            try {
              const meta = authUser.user_metadata || {};
              const name = meta.full_name || meta.name || '';
              const avatar = meta.avatar_url || meta.picture || '';
              const phone = meta.phone || authUser.phone || '';

              const { data: existingProfile } = await supabase
                .from('profiles')
                .select('id, name, avatar, phone')
                .eq('id', authUser.id)
                .maybeSingle();

              if (!existingProfile) {
                await supabase.from('profiles').insert({
                  id: authUser.id,
                  email: authUser.email || '',
                  name: name,
                  avatar: avatar,
                  phone: phone,
                });
              } else {
                const updates: Record<string, any> = {};
                if (name && !existingProfile.name) {
                  updates.name = name;
                }
                if (avatar && !existingProfile.avatar) {
                  updates.avatar = avatar;
                }
                if (phone && !existingProfile.phone) {
                  updates.phone = phone;
                }
                if (Object.keys(updates).length > 0) {
                  await supabase.from('profiles').update(updates).eq('id', authUser.id);
                }
              }

              // 2. 自動記錄/更新獨立社群身分關聯表 (user_social_accounts)
              const provider = (
                authUser.app_metadata?.provider ||
                (meta.iss?.includes('facebook') ? 'facebook' : meta.iss?.includes('google') ? 'google' : '')
              ).toLowerCase();

              if (provider === 'google' || provider === 'facebook') {
                // 帳號建立時間和這次登入時間相近 → 第一次用第三方帳號登入，算註冊
                const created = Date.parse(authUser.created_at || '');
                const signedIn = Date.parse(authUser.last_sign_in_at || '');
                const isNewAccount = Number.isFinite(created) && Number.isFinite(signedIn) && Math.abs(signedIn - created) < 60_000;
                queueAuthEvent(isNewAccount ? 'sign_up' : 'login', provider);
              }

              if (provider && provider !== 'email') {
                const providerUserId =
                  authUser.identities?.find((i: any) => i.provider === provider)?.id || authUser.id;
                await supabase.from('user_social_accounts').upsert(
                  {
                    user_id: authUser.id,
                    provider: provider,
                    provider_user_id: String(providerUserId),
                    provider_email: authUser.email || '',
                    provider_name: name,
                    avatar_url: avatar,
                    last_sign_in_at: new Date().toISOString(),
                  },
                  { onConflict: 'provider,provider_user_id' }
                );
              }
            } catch (syncErr) {
              console.warn('OAuth 回調同步 profiles / user_social_accounts 失敗 (忽略以保障跳轉):', syncErr);
            }
          }

          setIsSuccess(true);
          setLoading(false);
          setMessage('您已成功登入會員。');
          redirectTimer = window.setTimeout(() => {
            navigate(destination);
          }, 1500);
        } else {
          setMessage('驗證連結無效或已過期，請重新登入');
          setLoading(false);
        }
      } catch (error: any) {
        console.error('Confirmation error:', error);
        setMessage('登入暫時無法完成，請稍後再試');
        setLoading(false);
      }
    };

    handleAuthConfirm();

    return () => {
      if (redirectTimer) window.clearTimeout(redirectTimer);
    };
  }, [navigate, searchParams, destination]);

  return (
    <div className="min-h-screen bg-linear-to-br/srgb from-gray-50 to-gray-100 flex items-center justify-center py-12 px-4 sm:px-6 lg:px-8">
      <div className="max-w-md w-full space-y-8">
        <div className="text-center">
          <h2 className="mt-6 text-3xl font-bold text-gray-900">
            登入驗證
          </h2>
          <p className="mt-2 text-sm text-gray-600">
            正在確認您的會員登入
          </p>
        </div>

        <div className="bg-white rounded-lg shadow-md p-8">
          <div className="text-center">
            {loading ? (
              <div>
                <div className="w-16 h-16 mx-auto mb-4 bg-blue-100 rounded-full flex items-center justify-center">
                  <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600"></div>
                </div>
                <h3 className="text-lg font-medium text-gray-900 mb-2">
                  正在驗證中...
                </h3>
                <p className="text-sm text-gray-600">
                  請稍候，我們正在確認您的帳號
                </p>
              </div>
            ) : (
              <div>
                <div className={`w-16 h-16 mx-auto mb-4 rounded-full flex items-center justify-center ${
                  isSuccess ? 'bg-green-100' : 'bg-red-100'
                }`}>
                  <i className={`text-2xl ${
                    isSuccess 
                      ? 'ri-check-line text-green-600' 
                      : 'ri-error-warning-line text-red-600'
                  }`}></i>
                </div>
                <h3 className={`text-lg font-medium mb-2 ${
                  isSuccess ? 'text-green-900' : 'text-red-900'
                }`}>
                  {isSuccess ? '登入成功' : '登入未完成'}
                </h3>
                <p className={`text-sm mb-6 ${
                  isSuccess ? 'text-green-600' : 'text-red-600'
                }`}>
                  {message}
                </p>
                
                {isSuccess ? (
                  <div className="space-y-3">
                    <div className="flex items-center justify-center space-x-2 text-sm text-gray-600">
                      <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-gray-400"></div>
                      <span>即將前往{destinationLabel}…</span>
                    </div>
                    <button
                      onClick={() => navigate(destination)}
                      className="w-full py-3 bg-gray-900 text-white rounded-md font-medium hover:bg-gray-800 transition-colors cursor-pointer whitespace-nowrap"
                    >
                      立即前往{destinationLabel}
                    </button>
                  </div>
                ) : (
                  <div className="space-y-3">
                    <button
                      onClick={() => navigate('/login')}
                      className="w-full py-3 bg-gray-900 text-white rounded-md font-medium hover:bg-gray-800 transition-colors cursor-pointer whitespace-nowrap"
                    >
                      返回登入頁
                    </button>
                    <p className="text-xs text-gray-500">
                      如果問題持續發生，請聯繫客服支援
                    </p>
                  </div>
                )}
              </div>
            )}
          </div>
        </div>

        <div className="text-center">
          <button
            onClick={() => navigate('/')}
            className="text-sm text-brand hover:text-brand cursor-pointer"
          >
            返回首頁
          </button>
        </div>
      </div>
    </div>
  );
}
