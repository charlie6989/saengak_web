import { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import Header from '../../components/feature/Header';
import Footer from '../../components/feature/Footer';
import LucissiMemberPerkCard from '../../components/feature/LucissiMemberPerkCard';
import { CARE_PILLARS } from '../../content/carePillars';
import { useAuth } from '../../contexts/AuthContext';
import { isFirstSignIn } from '../../lib/memberWelcome';

interface WelcomeUser {
  email?: string | null;
  name?: string;
  created_at?: string | null;
  email_confirmed_at?: string | null;
  last_sign_in_at?: string | null;
  user_metadata?: {
    name?: string;
    full_name?: string;
  };
}

export function WelcomeContent({
  user,
  useMockData = false,
}: {
  user: WelcomeUser;
  useMockData?: boolean;
}) {
  const firstSignIn = isFirstSignIn(user);
  const displayName = (
    user.name ||
    user.user_metadata?.name ||
    user.user_metadata?.full_name ||
    user.email ||
    '會員'
  ).trim();

  return (
    <main className="mx-auto max-w-5xl px-4 pb-24 pt-[120px] sm:px-6 lg:px-8">
      {/* 歡迎標題 */}
      <section className="mb-8 border border-gray-200 bg-white p-6 sm:p-10">
        <p className="mb-2 text-xs font-medium tracking-[0.18em] text-brand">
          {firstSignIn ? 'WELCOME MEMBER' : 'WELCOME BACK'}
        </p>
        <h1 className="text-3xl font-bold text-brand sm:text-4xl">
          {firstSignIn ? '歡迎加入 LUCISSI CARE！' : '歡迎回來'}
        </h1>
        {/* ph-no-capture：會員姓名與 Email 不進入 PostHog 畫面錄影 */}
        <p className="mt-3 text-base text-gray-700 ph-no-capture">
          嗨 {displayName}，您已完成登入。
          {useMockData && (
            <span className="ml-2 bg-blush px-2 py-0.5 text-xs font-medium text-brand">
              假數據模式
            </span>
          )}
        </p>
        <p className="mt-2 max-w-2xl text-sm leading-6 text-gray-500">
          {firstSignIn
            ? '從私密保養、舒適內搭到生理期照護，隨時依照自己的需要開始挑選。'
            : '歡迎回到 LUCISSI CARE，可直接繼續瀏覽商品或前往會員中心查看訂單與優惠券。'}
        </p>

        <div className="mt-6 flex flex-wrap items-center gap-3">
          <Link
            to="/products"
            className="inline-flex min-h-11 items-center justify-center bg-brand px-6 py-3 text-sm font-semibold text-white transition-colors hover:bg-brand-ink"
          >
            開始瀏覽商品
          </Link>
          <Link
            to="/profile"
            className="inline-flex min-h-11 items-center justify-center border border-brand px-6 py-3 text-sm font-semibold text-brand transition-colors hover:bg-blush"
          >
            前往會員中心
          </Link>
          <Link
            to="/promotion"
            className="inline-flex min-h-11 items-center px-3 py-3 text-sm font-medium text-brand underline underline-offset-4 hover:text-brand-ink"
          >
            查看全部優惠活動
          </Link>
        </div>
      </section>

      {/* 新會員首單免運領取卡片（由 VITE_PUBLIC_LUCISSI_MEMBER_PERK_ENABLED 控制） */}
      <LucissiMemberPerkCard className="mb-8" />

      {/* 現行三大照護分類快速入口 */}
      <section aria-labelledby="welcome-pillars-title" className="border border-gray-200 bg-white p-6 sm:p-8">
        <p className="mb-2 text-xs font-medium tracking-[0.18em] text-brand">EXPLORE BY CARE</p>
        <h2 id="welcome-pillars-title" className="text-xl font-semibold text-brand sm:text-2xl">
          從日常照護開始逛
        </h2>
        <p className="mt-2 text-sm leading-6 text-gray-500">
          點選想了解的照護面向，直接查看對應商品與選購指南。
        </p>

        <ul className="mt-6 grid grid-cols-1 gap-4 md:grid-cols-3">
          {CARE_PILLARS.map((pillar) => (
            <li key={pillar.id}>
              <Link
                to={`/products?category=${pillar.name}`}
                className={`group flex h-full flex-col border border-gray-200 p-5 transition-colors hover:border-brand ${
                  pillar.id === 'period' ? 'bg-rose-tint' : 'bg-ivory'
                }`}
              >
                <p className="text-[11px] font-medium tracking-[0.16em] text-gray-500">
                  {pillar.eyebrow}
                </p>
                <h3 className="mt-1 text-lg font-semibold text-brand">{pillar.name}</h3>
                <p className="mt-2 text-sm leading-6 text-gray-600">{pillar.teaser}</p>
                <span className="mt-auto pt-4 text-sm font-medium text-brand group-hover:underline">
                  看看{pillar.name}
                  <span aria-hidden="true" className="ml-2">→</span>
                </span>
              </Link>
            </li>
          ))}
        </ul>
      </section>
    </main>
  );
}

export default function WelcomePage() {
  const navigate = useNavigate();
  const { user: authUser, isLoading: isAuthLoading } = useAuth();
  const [mockUser, setMockUser] = useState<WelcomeUser | null>(null);
  const useMockData =
    import.meta.env.DEV &&
    typeof window !== 'undefined' &&
    window.localStorage.getItem('useMockAuth') === 'true';

  useEffect(() => {
    if (useMockData) {
      try {
        const raw = window.localStorage.getItem('mockCurrentUser');
        if (raw) {
          setMockUser(JSON.parse(raw) as WelcomeUser);
          return;
        }
      } catch {
        // ignore invalid mock state
      }
      navigate('/login');
      return;
    }

    if (!isAuthLoading && !authUser) {
      navigate('/login');
    }
  }, [authUser, isAuthLoading, navigate, useMockData]);

  const activeUser: WelcomeUser | null = useMockData ? mockUser : authUser;
  const loading = useMockData ? !mockUser : isAuthLoading;

  if (loading || !activeUser) {
    return (
      <div className="min-h-screen bg-ivory flex items-center justify-center">
        <div className="animate-spin rounded-full h-10 w-10 border-b-2 border-brand"></div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-ivory" style={{ fontFamily: 'Noto Sans TC, sans-serif' }}>
      <Header />
      <WelcomeContent user={activeUser} useMockData={useMockData} />
      <Footer />
    </div>
  );
}
