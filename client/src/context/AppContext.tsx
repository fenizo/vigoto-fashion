import { createContext, useContext, useState, useEffect, useCallback, ReactNode } from 'react';
import type { User, Toast, ToastType } from '../types';
import { cartApi, wishlistApi } from '../api/client';

interface AppContextType {
  // Auth
  user: User | null;
  token: string | null;
  setAuth: (user: User, token: string) => void;
  logout: () => void;

  // Cart
  cartCount: number;
  refreshCart: () => void;

  // Wishlist
  wishlistIds: number[];
  toggleWishlist: (productId: number) => void;
  isWishlisted: (productId: number) => boolean;

  // Toast
  toasts: Toast[];
  showToast: (message: string, type?: ToastType) => void;
}

const AppContext = createContext<AppContextType | null>(null);

export function AppProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<User | null>(() => {
    try {
      const stored = localStorage.getItem('vgt_user');
      return stored ? JSON.parse(stored) : null;
    } catch { return null; }
  });
  const [token, setToken] = useState<string | null>(() => localStorage.getItem('vgt_token'));
  const [cartCount, setCartCount] = useState(0);
  const [wishlistIds, setWishlistIds] = useState<number[]>([]);
  const [toasts, setToasts] = useState<Toast[]>([]);

  const showToast = useCallback((message: string, type: ToastType = 'success') => {
    const id = Math.random().toString(36).slice(2);
    setToasts(prev => [...prev, { id, message, type }]);
    setTimeout(() => setToasts(prev => prev.filter(t => t.id !== id)), 3200);
  }, []);

  const refreshCart = useCallback(async () => {
    if (!token) { setCartCount(0); return; }
    try {
      const res = await cartApi.get();
      if (res.data.ok && res.data.data) {
        setCartCount(res.data.data.reduce((sum, item) => sum + item.qty, 0));
      }
    } catch { setCartCount(0); }
  }, [token]);

  const refreshWishlist = useCallback(async () => {
    if (!token) { setWishlistIds([]); return; }
    try {
      const res = await wishlistApi.get();
      if (res.data.ok && res.data.data) setWishlistIds(res.data.data);
    } catch { setWishlistIds([]); }
  }, [token]);

  useEffect(() => {
    if (token) {
      refreshCart();
      refreshWishlist();
    } else {
      setCartCount(0);
      setWishlistIds([]);
    }
  }, [token, refreshCart, refreshWishlist]);

  const setAuth = useCallback((newUser: User, newToken: string) => {
    localStorage.setItem('vgt_token', newToken);
    localStorage.setItem('vgt_user', JSON.stringify(newUser));
    setUser(newUser);
    setToken(newToken);
  }, []);

  const logout = useCallback(() => {
    localStorage.removeItem('vgt_token');
    localStorage.removeItem('vgt_user');
    setUser(null);
    setToken(null);
    setCartCount(0);
    setWishlistIds([]);
  }, []);

  const toggleWishlist = useCallback(async (productId: number) => {
    if (!token) { showToast('Please login to save wishlist', 'info'); return; }
    try {
      const res = await wishlistApi.toggle(productId);
      if (res.data.ok) {
        const added = res.data.data?.added;
        setWishlistIds(prev =>
          added ? [...prev, productId] : prev.filter(id => id !== productId)
        );
        showToast(added ? 'Added to wishlist' : 'Removed from wishlist');
      }
    } catch { showToast('Something went wrong', 'error'); }
  }, [token, showToast]);

  const isWishlisted = useCallback((productId: number) => wishlistIds.includes(productId), [wishlistIds]);

  return (
    <AppContext.Provider value={{
      user, token, setAuth, logout,
      cartCount, refreshCart,
      wishlistIds, toggleWishlist, isWishlisted,
      toasts, showToast
    }}>
      {children}
    </AppContext.Provider>
  );
}

export function useApp() {
  const ctx = useContext(AppContext);
  if (!ctx) throw new Error('useApp must be used within AppProvider');
  return ctx;
}
