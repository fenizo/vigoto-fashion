import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { ordersApi } from '../api/client';
import type { Order } from '../types';
import { useApp } from '../context/AppContext';

const STATUS_COLORS: Record<string, string> = {
  processing: 'bg-amber-50 text-amber-700',
  shipped: 'bg-blue-50 text-blue-700',
  delivered: 'bg-emerald-50 text-emerald-700',
  cancelled: 'bg-red-50 text-red-700',
};

const STATUS_ICONS: Record<string, string> = {
  processing: 'pending',
  shipped: 'local_shipping',
  delivered: 'check_circle',
  cancelled: 'cancel',
};

export default function Profile() {
  const navigate = useNavigate();
  const { user, logout, wishlistIds, cartCount } = useApp();
  const [orders, setOrders] = useState<Order[]>([]);
  const [loading, setLoading] = useState(true);
  const [showLogout, setShowLogout] = useState(false);
  const [expandedOrder, setExpandedOrder] = useState<string | null>(null);

  useEffect(() => {
    ordersApi.getAll()
      .then(res => { if (res.data.ok) setOrders(res.data.data || []); })
      .catch(() => {})
      .finally(() => setLoading(false));
  }, []);

  const handleLogout = () => {
    logout();
    navigate('/');
  };

  if (!user) return null;

  return (
    <div className="max-w-screen-md mx-auto px-4 py-4">
      {/* Profile card */}
      <div className="bg-gradient-to-r from-primary/10 to-pink-50 rounded-3xl p-5 mb-5">
        <div className="flex items-center gap-4">
          <div className="w-14 h-14 bg-primary/20 rounded-full flex items-center justify-center">
            <span className="text-primary font-bold text-xl">{user.name[0].toUpperCase()}</span>
          </div>
          <div className="flex-1">
            <h1 className="font-serif text-xl font-semibold">{user.name}</h1>
            <p className="text-sm text-gray-500">{user.email}</p>
          </div>
          <button onClick={() => setShowLogout(true)} className="p-2 text-gray-400">
            <span className="material-symbols-outlined">logout</span>
          </button>
        </div>

        {/* Stats */}
        <div className="grid grid-cols-3 gap-3 mt-4">
          {[
            { label: 'Orders', value: orders.length, icon: 'shopping_bag' },
            { label: 'Wishlist', value: wishlistIds.length, icon: 'favorite' },
            { label: 'Cart', value: cartCount, icon: 'shopping_cart' },
          ].map(s => (
            <div key={s.label} className="bg-white/70 rounded-2xl p-3 text-center">
              <span className={`material-symbols-outlined text-primary text-lg`}>{s.icon}</span>
              <p className="font-bold text-lg mt-0.5">{s.value}</p>
              <p className="text-xs text-gray-500">{s.label}</p>
            </div>
          ))}
        </div>
      </div>

      {/* Quick actions */}
      <div className="grid grid-cols-2 gap-3 mb-5">
        {[
          { label: 'My Wishlist', icon: 'favorite', path: '/wishlist' },
          { label: 'My Cart', icon: 'shopping_bag', path: '/cart' },
        ].map(a => (
          <button key={a.path} onClick={() => navigate(a.path)}
            className="bg-white rounded-2xl p-4 flex items-center gap-3 text-sm font-medium text-gray-700">
            <span className="material-symbols-outlined text-primary text-2xl">{a.icon}</span>
            {a.label}
          </button>
        ))}
      </div>

      {/* Orders */}
      <div>
        <h2 className="font-serif text-lg font-semibold mb-3">My Orders</h2>
        {loading ? (
          <div className="space-y-3">
            {[1, 2].map(i => (
              <div key={i} className="bg-white rounded-2xl p-4 space-y-2">
                <div className="h-4 bg-gray-100 rounded animate-shimmer w-1/3" />
                <div className="h-3 bg-gray-100 rounded animate-shimmer w-full" />
              </div>
            ))}
          </div>
        ) : !orders.length ? (
          <div className="text-center py-12">
            <span className="material-symbols-outlined text-5xl text-gray-200">receipt_long</span>
            <p className="text-gray-400 mt-3 mb-5">No orders yet</p>
            <button onClick={() => navigate('/products')} className="bg-primary text-white px-5 py-2.5 rounded-2xl font-semibold text-sm">
              Shop Now
            </button>
          </div>
        ) : (
          <div className="space-y-3">
            {orders.map(order => (
              <div key={order.id} className="bg-white rounded-2xl overflow-hidden">
                <button
                  onClick={() => setExpandedOrder(expandedOrder === order.id ? null : order.id)}
                  className="w-full p-4 text-left"
                >
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <p className="font-semibold text-sm">{order.id}</p>
                      <p className="text-xs text-gray-400 mt-0.5">
                        {new Date(order.created_at).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' })}
                        · {order.items?.length || 0} items
                      </p>
                    </div>
                    <div className="text-right shrink-0">
                      <p className="font-bold text-sm">₹{order.total.toLocaleString()}</p>
                      <span className={`inline-flex items-center gap-1 text-xs px-2 py-0.5 rounded-full mt-1 ${STATUS_COLORS[order.status]}`}>
                        <span className="material-symbols-outlined text-xs" style={{ fontVariationSettings: "'FILL' 1" }}>{STATUS_ICONS[order.status]}</span>
                        {order.status.charAt(0).toUpperCase() + order.status.slice(1)}
                      </span>
                    </div>
                  </div>
                </button>

                {expandedOrder === order.id && (
                  <div className="border-t border-gray-50 px-4 pb-4">
                    {/* Items */}
                    <div className="space-y-3 mt-3">
                      {(order.items || []).map((item, idx) => (
                        <div key={idx} className="flex gap-3">
                          {item.image && <img src={item.image} alt={item.name} className="w-12 h-14 object-cover rounded-xl shrink-0" />}
                          <div>
                            <p className="text-sm font-medium">{item.name}</p>
                            <p className="text-xs text-gray-400">Size: {item.size} · Qty: {item.qty}</p>
                            <p className="text-sm font-bold">₹{item.price.toLocaleString()}</p>
                          </div>
                        </div>
                      ))}
                    </div>
                    {/* Address */}
                    <div className="mt-3 pt-3 border-t border-gray-50">
                      <p className="text-xs text-gray-400 mb-0.5">Delivered to</p>
                      <p className="text-sm text-gray-700">{order.addr_name} · {order.addr_line1}, {order.addr_city}</p>
                    </div>
                  </div>
                )}
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Logout confirm */}
      {showLogout && (
        <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/40 p-4">
          <div className="bg-white rounded-3xl p-6 w-full max-w-sm">
            <h3 className="font-semibold text-lg mb-2">Sign Out?</h3>
            <p className="text-gray-500 text-sm mb-5">You'll need to sign in again to access your account.</p>
            <div className="flex gap-3">
              <button onClick={() => setShowLogout(false)}
                className="flex-1 py-3 border border-gray-200 rounded-2xl text-sm font-medium">Cancel</button>
              <button onClick={handleLogout}
                className="flex-1 py-3 bg-red-500 text-white rounded-2xl text-sm font-semibold">Sign Out</button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
