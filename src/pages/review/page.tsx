/**
 * 留下使用心得（/review，2026-12-23，docs/REVIEWS_BUYER_PLAN.md）
 * 不用登入：輸入訂單編號與結帳 Email，訂單出貨後即可對每件商品留下評價，審核後顯示在商品頁。
 */
import { useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import Header from '../../components/feature/Header';
import Footer from '../../components/feature/Footer';
import AuthCaptcha, { guestCheckoutSiteKey } from '../../components/feature/AuthCaptcha';
import {
  REVIEWER_NAME_MAX_LENGTH,
  REVIEW_COMMENT_MAX_LENGTH,
  REVIEW_COMMENT_MIN_LENGTH,
  REVIEW_COMMENT_PROBLEM_MESSAGES,
  REVIEW_LOOKUP_TURNSTILE_ACTION,
  normalizeOrderNumber,
  normalizeReviewEmail,
  reviewCommentProblem,
  reviewErrorMessage,
  type ReviewLookupResult,
  type ReviewableOrderItem,
} from '../../domain/buyerReviews';
import { trackReviewLookup, trackReviewSubmit } from '../../lib/funnelEvents';

const fontStyle = { fontFamily: 'Noto Sans TC, sans-serif' };

class ReviewApiError extends Error {
  readonly code?: string;
  constructor(code?: string) {
    super(reviewErrorMessage(code));
    this.code = code;
  }
}

async function postReviews<T>(body: Record<string, unknown>): Promise<T> {
  let response: Response;
  try {
    response = await fetch('/api/reviews', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(body),
    });
  } catch {
    throw new ReviewApiError('REVIEW_UNAVAILABLE');
  }
  const data = await response.json().catch(() => null) as (T & { code?: string }) | null;
  if (!response.ok || !data) throw new ReviewApiError(data?.code ?? 'REVIEW_UNAVAILABLE');
  return data;
}

/** 已評價商品的狀態文字。 */
export function reviewStatusLabel(status: string | null): string | null {
  if (!status) return null;
  if (status === 'published') return '已送出・已顯示在商品頁';
  if (status === 'pending') return '已送出・審核中';
  return '已送出';
}

export function lookupFormError(orderNumber: string, email: string, captchaToken: string): string | null {
  if (!normalizeOrderNumber(orderNumber)) return '請輸入訂單編號，例如 #1001。';
  if (!normalizeReviewEmail(email)) return '請輸入結帳時填寫的 Email。';
  if (!captchaToken) return '請先完成安全驗證。';
  return null;
}

interface ItemDraft {
  rating: number;
  comment: string;
  error: string;
  submitting: boolean;
  submitted: boolean;
}

const emptyDraft: ItemDraft = { rating: 5, comment: '', error: '', submitting: false, submitted: false };

function StarInput({ value, onChange, idPrefix }: { value: number; onChange: (rating: number) => void; idPrefix: string }) {
  return (
    <div className="flex items-center gap-1" role="radiogroup" aria-label="評分">
      {[1, 2, 3, 4, 5].map((star) => (
        <button
          key={star}
          type="button"
          role="radio"
          aria-checked={value === star}
          aria-label={`${star} 顆星`}
          id={`${idPrefix}-star-${star}`}
          onClick={() => onChange(star)}
          className="p-1 text-2xl leading-none text-amber-400"
        >
          <i className={star <= value ? 'ri-star-fill' : 'ri-star-line text-gray-300'} aria-hidden="true"></i>
        </button>
      ))}
    </div>
  );
}

function ItemReviewCard({
  item,
  draft,
  onChange,
  onSubmit,
}: {
  item: ReviewableOrderItem;
  draft: ItemDraft;
  onChange: (next: Partial<ItemDraft>) => void;
  onSubmit: () => void;
}) {
  const alreadyLabel = draft.submitted ? '已送出・審核中' : reviewStatusLabel(item.reviewStatus);
  const commentId = `review-comment-${item.orderItemId}`;
  return (
    <li className="rounded-xl border border-gray-200 bg-white p-5" data-testid="review-item">
      <div className="flex items-center gap-3">
        {item.imageUrl && (
          <img src={item.imageUrl} alt="" className="h-16 w-16 shrink-0 rounded-lg object-cover" loading="lazy" />
        )}
        <p className="font-semibold text-gray-900" style={fontStyle}>{item.productName}</p>
      </div>
      {alreadyLabel ? (
        <p className="mt-4 rounded-lg bg-blush px-3 py-2 text-sm text-brand" data-testid="review-item-done">
          {alreadyLabel}
        </p>
      ) : (
        <div className="mt-4 space-y-3">
          <StarInput value={draft.rating} onChange={(rating) => onChange({ rating, error: '' })} idPrefix={item.orderItemId} />
          <div>
            <label htmlFor={commentId} className="mb-1 block text-xs font-semibold text-gray-700">
              使用心得 <span className="text-red-500">*</span>
            </label>
            <textarea
              id={commentId}
              value={draft.comment}
              onChange={(e) => onChange({ comment: e.target.value, error: '' })}
              maxLength={REVIEW_COMMENT_MAX_LENGTH}
              rows={4}
              className="w-full rounded-lg border border-gray-300 px-3 py-2 text-base focus:border-brand focus:outline-none"
              placeholder="穿起來或用起來的感覺、適合什麼情況……"
            />
            <p className="mt-1 text-xs text-gray-500">
              {REVIEW_COMMENT_MIN_LENGTH}–{REVIEW_COMMENT_MAX_LENGTH} 字，目前 {Array.from(draft.comment.trim()).length} 字
            </p>
          </div>
          {draft.error && <p className="text-sm text-red-600" role="alert">{draft.error}</p>}
          <button
            type="button"
            onClick={onSubmit}
            disabled={draft.submitting}
            className="w-full rounded-sm bg-brand py-3 text-sm font-semibold text-white disabled:opacity-70"
            style={fontStyle}
          >
            {draft.submitting ? '送出中…' : '送出心得'}
          </button>
        </div>
      )}
    </li>
  );
}

export default function ReviewPage() {
  const [searchParams] = useSearchParams();
  const [orderNumber, setOrderNumber] = useState(() => searchParams.get('order') ?? '');
  const [email, setEmail] = useState('');
  const [captchaToken, setCaptchaToken] = useState('');
  const [captchaResetKey, setCaptchaResetKey] = useState(0);
  const [lookupError, setLookupError] = useState('');
  const [isLooking, setIsLooking] = useState(false);
  const [result, setResult] = useState<ReviewLookupResult | null>(null);
  const [reviewerName, setReviewerName] = useState('');
  const [drafts, setDrafts] = useState<Record<string, ItemDraft>>({});

  const updateDraft = (id: string, next: Partial<ItemDraft>) =>
    setDrafts((current) => ({ ...current, [id]: { ...(current[id] ?? emptyDraft), ...next } }));

  const handleLookup = async (event: React.FormEvent) => {
    event.preventDefault();
    const problem = lookupFormError(orderNumber, email, captchaToken);
    if (problem) {
      setLookupError(problem);
      return;
    }
    setLookupError('');
    setIsLooking(true);
    try {
      const data = await postReviews<ReviewLookupResult>({
        action: 'lookup',
        orderNumber,
        email,
        turnstileToken: captchaToken,
      });
      trackReviewLookup('ok', data.items.length);
      setResult(data);
    } catch (err) {
      const code = err instanceof ReviewApiError ? err.code : undefined;
      trackReviewLookup(code ?? 'REVIEW_UNAVAILABLE');
      setLookupError(err instanceof Error ? err.message : reviewErrorMessage(undefined));
    } finally {
      // Turnstile token 只能用一次
      setCaptchaToken('');
      setCaptchaResetKey((key) => key + 1);
      setIsLooking(false);
    }
  };

  const handleSubmit = async (item: ReviewableOrderItem) => {
    if (!result) return;
    const draft = drafts[item.orderItemId] ?? emptyDraft;
    const problem = reviewCommentProblem(draft.comment);
    if (problem) {
      updateDraft(item.orderItemId, { error: REVIEW_COMMENT_PROBLEM_MESSAGES[problem] });
      return;
    }
    updateDraft(item.orderItemId, { submitting: true, error: '' });
    try {
      await postReviews({
        action: 'submit',
        token: result.token,
        orderItemId: item.orderItemId,
        rating: draft.rating,
        comment: draft.comment.trim(),
        reviewerName: reviewerName.trim() || undefined,
      });
      trackReviewSubmit('ok', draft.rating, 'order_lookup');
      updateDraft(item.orderItemId, { submitting: false, submitted: true });
    } catch (err) {
      const code = err instanceof ReviewApiError ? err.code : undefined;
      trackReviewSubmit(code ?? 'REVIEW_UNAVAILABLE', draft.rating, 'order_lookup');
      if (code === 'REVIEW_ALREADY_SUBMITTED') {
        updateDraft(item.orderItemId, { submitting: false, submitted: true });
        return;
      }
      if (code === 'REVIEW_TOKEN_EXPIRED') setResult(null);
      updateDraft(item.orderItemId, {
        submitting: false,
        error: err instanceof Error ? err.message : reviewErrorMessage(undefined),
      });
      if (code === 'REVIEW_TOKEN_EXPIRED') setLookupError(reviewErrorMessage(code));
    }
  };

  const allDone = result?.items.length
    ? result.items.every((item) => item.reviewStatus || drafts[item.orderItemId]?.submitted)
    : false;

  return (
    <div className="min-h-screen bg-[#F7F6F3]">
      <Header />
      <main className="mx-auto max-w-2xl px-4 pb-20 pt-32">
        <h1 className="mb-3 text-2xl font-bold text-gray-900 md:text-3xl" style={fontStyle}>留下使用心得</h1>
        <p className="mb-8 text-sm leading-7 text-gray-600">
          收到商品後，用訂單編號和結帳時填寫的 Email 就能留下心得，不用註冊。心得經審核後顯示在商品頁。
        </p>

        {!result ? (
          <form onSubmit={handleLookup} className="space-y-4 rounded-2xl border border-gray-200 bg-white p-6" noValidate>
            <div>
              <label htmlFor="review-order-number" className="mb-1 block text-xs font-semibold text-gray-700">
                訂單編號 <span className="text-red-500">*</span>
              </label>
              <input
                id="review-order-number"
                value={orderNumber}
                onChange={(e) => setOrderNumber(e.target.value)}
                inputMode="numeric"
                autoComplete="off"
                placeholder="#1001"
                className="w-full rounded-lg border border-gray-300 px-3 py-2.5 text-base focus:border-brand focus:outline-none"
              />
              <p className="mt-1 text-xs text-gray-500">在訂單確認信或出貨通知信的標題可以找到。</p>
            </div>
            <div>
              <label htmlFor="review-email" className="mb-1 block text-xs font-semibold text-gray-700">
                結帳 Email <span className="text-red-500">*</span>
              </label>
              <input
                id="review-email"
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                autoComplete="email"
                className="w-full rounded-lg border border-gray-300 px-3 py-2.5 text-base focus:border-brand focus:outline-none"
              />
            </div>
            {guestCheckoutSiteKey ? (
              <AuthCaptcha
                siteKey={guestCheckoutSiteKey}
                action={REVIEW_LOOKUP_TURNSTILE_ACTION}
                onTokenChange={setCaptchaToken}
                resetKey={captchaResetKey}
              />
            ) : (
              <p className="text-sm text-amber-800">安全驗證暫時無法使用，請稍後再試。</p>
            )}
            {lookupError && <p className="text-sm text-red-600" role="alert" data-testid="review-lookup-error">{lookupError}</p>}
            <button
              type="submit"
              disabled={isLooking || !guestCheckoutSiteKey}
              className="w-full rounded-sm bg-brand py-3 text-sm font-semibold text-white disabled:opacity-70"
              style={fontStyle}
            >
              {isLooking ? '查詢中…' : '查詢訂單'}
            </button>
            <p className="text-xs leading-6 text-gray-500">
              會員也可以在
              <Link to="/profile?tab=orders" className="mx-1 font-semibold text-brand underline">會員中心「我的訂單」</Link>
              留下心得。
            </p>
          </form>
        ) : (
          <section className="space-y-5" data-testid="review-items">
            <div className="flex items-center justify-between">
              <p className="text-sm text-gray-700">訂單 <span className="font-semibold">{result.orderNumber}</span></p>
              <button
                type="button"
                className="text-sm font-semibold text-brand underline"
                onClick={() => {
                  setResult(null);
                  setDrafts({});
                }}
              >
                查詢其他訂單
              </button>
            </div>
            <div className="rounded-xl border border-gray-200 bg-white p-5">
              <label htmlFor="review-name" className="mb-1 block text-xs font-semibold text-gray-700">顯示名稱（選填）</label>
              <input
                id="review-name"
                value={reviewerName}
                onChange={(e) => setReviewerName(e.target.value)}
                maxLength={REVIEWER_NAME_MAX_LENGTH}
                autoComplete="nickname"
                placeholder="例如：小美"
                className="w-full rounded-lg border border-gray-300 px-3 py-2.5 text-base focus:border-brand focus:outline-none"
              />
              <p className="mt-1 text-xs text-gray-500">沒填會顯示部分遮住的 Email，例如 c***@gmail.com。</p>
            </div>
            {result.items.length === 0 ? (
              <p className="text-sm text-gray-600">這張訂單沒有可以評價的商品。</p>
            ) : (
              <ul className="space-y-4">
                {result.items.map((item) => (
                  <ItemReviewCard
                    key={item.orderItemId}
                    item={item}
                    draft={drafts[item.orderItemId] ?? emptyDraft}
                    onChange={(next) => updateDraft(item.orderItemId, next)}
                    onSubmit={() => void handleSubmit(item)}
                  />
                ))}
              </ul>
            )}
            {allDone && (
              <p className="rounded-xl bg-white p-5 text-center text-sm leading-7 text-gray-700" data-testid="review-thanks">
                謝謝你的分享，審核後會顯示在商品頁。
                <br />
                <Link to="/products" className="font-semibold text-brand underline">繼續逛逛</Link>
              </p>
            )}
          </section>
        )}
      </main>
      <Footer />
    </div>
  );
}
