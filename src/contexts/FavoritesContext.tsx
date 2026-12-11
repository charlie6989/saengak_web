import React, { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import { useAuth } from './AuthContext';
import { isSupabaseConfigured, supabase } from '../lib/supabase';
import { captureExceptionSafe } from '../lib/sentry';

export const GUEST_FAVORITES_STORAGE_KEY = 'lucissi:guest-favorites';

export interface FavoriteProductInput {
  id: string | number;
  name: string;
  price: number;
  image?: string;
  variantGid?: string | null;
}

export interface FavoritesContextType {
  favoriteIds: ReadonlySet<string>;
  isFavorite: (productId: string | number) => boolean;
  toggleFavorite: (product: FavoriteProductInput) => Promise<boolean>;
  markRemoved: (productId: string | number) => void;
}

/** 統一轉換商品 ID（去掉 Shopify GID 前綴），讓卡片、首頁與會員中心使用同一個鍵值。 */
export function normalizeFavoriteProductId(productId: string | number): string {
  const raw = String(productId ?? '').trim();
  if (!raw) return '';
  if (raw.includes('gid://shopify/Product/')) {
    return raw.split('/').pop() || raw;
  }
  return raw;
}

export function readGuestFavoriteIds(storage?: Pick<Storage, 'getItem'> | null): string[] {
  try {
    const target = storage ?? (typeof window !== 'undefined' ? window.localStorage : null);
    if (!target) return [];
    const parsed = JSON.parse(target.getItem(GUEST_FAVORITES_STORAGE_KEY) || '[]');
    if (!Array.isArray(parsed)) return [];
    return Array.from(
      new Set(
        parsed
          .map((item) => normalizeFavoriteProductId(typeof item === 'string' || typeof item === 'number' ? item : ''))
          .filter(Boolean),
      ),
    );
  } catch {
    return [];
  }
}

export function writeGuestFavoriteIds(ids: Iterable<string>, storage?: Pick<Storage, 'setItem'> | null): void {
  try {
    const target = storage ?? (typeof window !== 'undefined' ? window.localStorage : null);
    if (!target) return;
    target.setItem(GUEST_FAVORITES_STORAGE_KEY, JSON.stringify(Array.from(new Set(ids))));
  } catch {
    // 無痕模式或停用儲存時略過，不影響瀏覽。
  }
}

const EMPTY_SET: ReadonlySet<string> = new Set();

const DEFAULT_FAVORITES_CONTEXT: FavoritesContextType = {
  favoriteIds: EMPTY_SET,
  isFavorite: () => false,
  toggleFavorite: async () => false,
  markRemoved: () => undefined,
};

const FavoritesContext = createContext<FavoritesContextType>(DEFAULT_FAVORITES_CONTEXT);

export const FavoritesProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const { user, isLoading: isAuthLoading } = useAuth();
  const userId = user?.id ?? null;
  const [favoriteIds, setFavoriteIds] = useState<Set<string>>(() => new Set());

  useEffect(() => {
    if (isAuthLoading) return;

    if (!userId) {
      setFavoriteIds(new Set(readGuestFavoriteIds()));
      return;
    }

    if (!isSupabaseConfigured) {
      setFavoriteIds(new Set());
      return;
    }

    let active = true;
    void supabase
      .from('user_favorites')
      .select('product_id')
      .eq('user_id', userId)
      .then(({ data, error }) => {
        if (!active) return;
        if (error) {
          captureExceptionSafe(error, { source: 'FavoritesProvider.load' });
          setFavoriteIds(new Set());
          return;
        }
        const ids = (data || [])
          .map((row) => normalizeFavoriteProductId(row.product_id))
          .filter(Boolean);
        setFavoriteIds(new Set(ids));
      });

    return () => {
      active = false;
    };
  }, [userId, isAuthLoading]);

  const isFavorite = useCallback(
    (productId: string | number) => {
      const normalized = normalizeFavoriteProductId(productId);
      return Boolean(normalized) && favoriteIds.has(normalized);
    },
    [favoriteIds],
  );

  const markRemoved = useCallback(
    (productId: string | number) => {
      const normalized = normalizeFavoriteProductId(productId);
      if (!normalized) return;
      setFavoriteIds((prev) => {
        if (!prev.has(normalized)) return prev;
        const next = new Set(prev);
        next.delete(normalized);
        if (!userId) writeGuestFavoriteIds(next);
        return next;
      });
    },
    [userId],
  );

  const toggleFavorite = useCallback(
    async (product: FavoriteProductInput): Promise<boolean> => {
      const normalized = normalizeFavoriteProductId(product.id);
      if (!normalized) return false;

      const wasFavorite = favoriteIds.has(normalized);
      const nextIsFavorite = !wasFavorite;

      // 樂觀更新 UI
      setFavoriteIds((prev) => {
        const next = new Set(prev);
        if (nextIsFavorite) next.add(normalized);
        else next.delete(normalized);
        if (!userId) writeGuestFavoriteIds(next);
        return next;
      });

      if (!userId || !isSupabaseConfigured) {
        return nextIsFavorite;
      }

      try {
        if (nextIsFavorite) {
          const safePrice = Number.isFinite(Number(product.price)) && Number(product.price) >= 0
            ? Number(product.price)
            : 0;
          const { error } = await supabase.from('user_favorites').insert({
            user_id: userId,
            product_id: normalized,
            product_variant_gid: product.variantGid ?? null,
            product_name: product.name || '商品',
            product_price: safePrice,
            product_image: product.image || null,
          });
          // 23505 表示資料庫已有同一筆收藏，視為已收藏成功
          if (error && error.code !== '23505') {
            throw error;
          }
        } else {
          // 同時刪除正規化 ID 與可能殘留的完整 GID，確保舊資料也能正確取消收藏
          const possibleIds = [normalized, `gid://shopify/Product/${normalized}`];
          const { error } = await supabase
            .from('user_favorites')
            .delete()
            .eq('user_id', userId)
            .in('product_id', possibleIds);
          if (error) {
            throw error;
          }
        }
        return nextIsFavorite;
      } catch (err) {
        captureExceptionSafe(err, { source: 'FavoritesProvider.toggle' });
        // 寫入失敗時還原狀態，不假裝已收藏
        setFavoriteIds((prev) => {
          const reverted = new Set(prev);
          if (wasFavorite) reverted.add(normalized);
          else reverted.delete(normalized);
          return reverted;
        });
        return wasFavorite;
      }
    },
    [favoriteIds, userId],
  );

  const value = useMemo(
    () => ({ favoriteIds, isFavorite, toggleFavorite, markRemoved }),
    [favoriteIds, isFavorite, toggleFavorite, markRemoved],
  );

  return <FavoritesContext.Provider value={value}>{children}</FavoritesContext.Provider>;
};

export function useFavorites(): FavoritesContextType {
  return useContext(FavoritesContext);
}
