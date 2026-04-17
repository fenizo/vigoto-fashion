import { Routes, Route, Navigate, Outlet, useLocation } from 'react-router-dom';
import { useApp } from './context/AppContext';
import Header from './components/Header';
import BottomNav from './components/BottomNav';
import Toast from './components/Toast';
import AnnouncementBar from './components/AnnouncementBar';
import { useEffect, useRef } from 'react';

// Pages
import Home from './pages/Home';
import Products from './pages/Products';
import ProductDetail from './pages/ProductDetail';
import Cart from './pages/Cart';
import Checkout from './pages/Checkout';
import Login from './pages/Login';
import Profile from './pages/Profile';
import Wishlist from './pages/Wishlist';

// Admin
import AdminLayout from './pages/admin/AdminLayout';
import Dashboard from './pages/admin/Dashboard';
import ProductsAdmin from './pages/admin/ProductsAdmin';
import OrdersAdmin from './pages/admin/OrdersAdmin';
import CouponsAdmin from './pages/admin/CouponsAdmin';
import CategoriesAdmin from './pages/admin/CategoriesAdmin';
import BannersAdmin from './pages/admin/BannersAdmin';
import SettingsAdmin from './pages/admin/SettingsAdmin';
import UsersAdmin from './pages/admin/UsersAdmin';
import AnalyticsAdmin from './pages/admin/AnalyticsAdmin';

// ── Analytics tracker ─────────────────────────────────────────────────────────
let SESSION_ID = sessionStorage.getItem('vgt_sid') || (() => {
  const id = Math.random().toString(36).slice(2) + Date.now().toString(36);
  sessionStorage.setItem('vgt_sid', id); return id;
})();

function trackEvent(eventType: string, extra: Record<string, any> = {}) {
  const token = localStorage.getItem('vgt_token');
  fetch('/api/analytics/event', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', ...(token ? { Authorization: `Bearer ${token}` } : {}) },
    body: JSON.stringify({
      sessionId: SESSION_ID,
      eventType,
      referrer: document.referrer,
      ...extra,
    }),
  }).catch(() => {});
}

export { trackEvent };

function PageTracker() {
  const location = useLocation();
  const startRef = useRef(Date.now());

  useEffect(() => {
    const page = location.pathname + location.search;
    startRef.current = Date.now();
    trackEvent('pageview', { page });

    return () => {
      const duration = Math.round((Date.now() - startRef.current) / 1000);
      trackEvent('page_leave', { page, duration });
    };
  }, [location.pathname, location.search]);

  return null;
}

// ── Route guards ──────────────────────────────────────────────────────────────
function ProtectedRoute() {
  const { token } = useApp();
  if (!token) return <Navigate to="/login" replace />;
  return <Outlet />;
}

function AdminRoute() {
  const { user } = useApp();
  if (!user || user.role !== 'admin') return <Navigate to="/" replace />;
  return <Outlet />;
}

// ── Main layout ───────────────────────────────────────────────────────────────
function MainLayout() {
  return (
    <div className="min-h-screen pb-16 md:pb-0">
      <AnnouncementBar />
      <Header />
      <main><Outlet /></main>
      <BottomNav />
      <Toast />
    </div>
  );
}

export default function App() {
  return (
    <>
      <PageTracker />
      <Routes>
        {/* Main store routes */}
        <Route element={<MainLayout />}>
          <Route path="/" element={<Home />} />
          <Route path="/products" element={<Products />} />
          <Route path="/product/:id" element={<ProductDetail />} />
          <Route path="/login" element={<Login />} />
          <Route path="/wishlist" element={<Wishlist />} />

          <Route element={<ProtectedRoute />}>
            <Route path="/cart" element={<Cart />} />
            <Route path="/checkout" element={<Checkout />} />
            <Route path="/profile" element={<Profile />} />
          </Route>
        </Route>

        {/* Admin routes */}
        <Route element={<AdminRoute />}>
          <Route path="/admin" element={<AdminLayout />}>
            <Route index element={<Dashboard />} />
            <Route path="products" element={<ProductsAdmin />} />
            <Route path="orders" element={<OrdersAdmin />} />
            <Route path="coupons" element={<CouponsAdmin />} />
            <Route path="categories" element={<CategoriesAdmin />} />
            <Route path="banners" element={<BannersAdmin />} />
            <Route path="users" element={<UsersAdmin />} />
            <Route path="analytics" element={<AnalyticsAdmin />} />
            <Route path="settings" element={<SettingsAdmin />} />
          </Route>
        </Route>

        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </>
  );
}
