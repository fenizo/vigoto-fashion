import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { cartApi, couponsApi } from '../api/client';
import type { CartItem, Coupon } from '../types';
import { useApp } from '../context/AppContext';
import ImageSkeleton from '../components/ImageSkeleton';

const AVAILABLE_COUPONS = [
  { code: 'NFNEW15', desc: '15% off on first order' },
  { code: 'SAVE300', desc: '₹300 off on orders ₹1999+' },
  { code: 'VIGOTO10', desc: '10% off on orders ₹999+' },
];

export default function Cart() {
  const navigate = useNavigate();
  const { showToast, refreshCart } = useApp();
  const [items, setItems] = useState<CartItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [couponInput, setCouponInput] = useState('');
  const [appliedCoupon, setAppliedCoupon] = useState<Coupon | null>(null);
  const [couponLoading, setCouponLoading] = useState(false);

  const load = async () => {
    try {
      const res = await cartApi.get();
      if (res.data.ok) setItems(res.data.data || []);
    } catch {}
    setLoading(false);
  };

  useEffect(() => { load(); }, []);

  const updateQty = async (itemId: number, qty: number) => {
    if (qty < 1) return;
    try {
      await cartApi.updateQty(itemId, qty);
      setItems(prev => prev.map(i => i.id === itemId ? { ...i, qty } : i));
      refreshCart();
    } catch {}
  };

  const removeItem = async (itemId: number) => {
    try {
      await cartApi.remove(itemId);
      setItems(prev => prev.filter(i => i.id !== itemId));
      refreshCart();
      showToast('Removed from cart');
    } catch {}
  };

  const applyCoupon = async (code?: string) => {
    const c = (code || couponInput).trim().toUpperCase();
    if (!c) return;
    setCouponLoading(true);
    try {
      const res = await couponsApi.validate(c, subtotal);
      if (res.data.ok && res.data.data) {
        setAppliedCoupon(res.data.data);
        showToast(res.data.message || 'Coupon applied!');
      }
    } catch (e: any) {
      showToast(e.response?.data?.message || 'Invalid coupon', 'error');
    }
    setCouponLoading(false);
  };

  const subtotal = items.reduce((s, i) => s + i.price * i.qty, 0);
  const mrpTotal = items.reduce((s, i) => s + i.mrp * i.qty, 0);
  const discount = mrpTotal - subtotal;
  const couponDiscount = appliedCoupon?.discount || 0;
  const delivery = subtotal > 999 ? 0 : 99;
  const total = subtotal - couponDiscount + delivery;

  const checkout = () => {
    sessionStorage.setItem('vgt_coupon', appliedCoupon ? JSON.stringify(appliedCoupon) : '');
    navigate('/checkout');
  };

  if (loading) {
    return (
      <div className="max-w-screen-md mx-auto px-4 py-4 space-y-3">
        {[1, 2].map(i => (
          <div key={i} className="bg-white rounded-2xl p-4 flex gap-3">
            <div className="w-20 h-24 bg-gray-100 rounded-xl animate-shimmer shrink-0" />
            <div className="flex-1 space-y-2">
              <div className="h-4 bg-gray-100 rounded animate-shimmer w-3/4" />
              <div className="h-3 bg-gray-100 rounded animate-shimmer w-1/3" />
              <div className="h-5 bg-gray-100 rounded animate-shimmer w-1/2" />
            </div>
          </div>
        ))}
      </div>
    );
  }

  if (!items.length) {
    return (
      <div className="max-w-screen-md mx-auto px-4 py-20 text-center">
        <span className="material-symbols-outlined text-6xl text-gray-200">shopping_bag</span>
        <p className="text-gray-400 mt-3 mb-5">Your cart is empty</p>
        <button onClick={() => navigate('/products')} className="bg-primary text-white px-6 py-3 rounded-2xl font-semibold">
          Start Shopping
        </button>
      </div>
    );
  }

  return (
    <div className="max-w-screen-md mx-auto px-4 py-4">
      <h1 className="font-serif text-xl font-semibold mb-4">My Cart ({items.length})</h1>

      {/* Items */}
      <div className="space-y-3 mb-5">
        {items.map(item => (
          <div key={item.id} className="bg-white rounded-2xl p-3 flex gap-3">
            <div
              className="w-20 h-24 shrink-0 rounded-xl overflow-hidden cursor-pointer"
              onClick={() => navigate(`/product/${item.product_id}`)}
            >
              <ImageSkeleton src={item.image || '/placeholder.jpg'} alt={item.name}
                containerClassName="w-full h-full"
                className="w-full h-full object-cover" />
            </div>
            <div className="flex-1 min-w-0">
              <p className="text-sm font-medium text-gray-800 leading-snug line-clamp-2">{item.name}</p>
              <p className="text-xs text-gray-400 mt-0.5">Size: {item.size}</p>
              <div className="flex items-center gap-2 mt-1">
                <span className="font-bold text-gray-900">₹{(item.price).toLocaleString()}</span>
                <span className="text-xs text-gray-400 line-through">₹{(item.mrp).toLocaleString()}</span>
              </div>
              <div className="flex items-center justify-between mt-2">
                <div className="flex items-center border border-gray-200 rounded-xl overflow-hidden">
                  <button onClick={() => updateQty(item.id, item.qty - 1)}
                    className="px-3 py-1 text-gray-600 hover:bg-gray-50 text-lg leading-none">−</button>
                  <span className="px-3 text-sm font-semibold">{item.qty}</span>
                  <button onClick={() => updateQty(item.id, item.qty + 1)}
                    className="px-3 py-1 text-gray-600 hover:bg-gray-50 text-lg leading-none">+</button>
                </div>
                <button onClick={() => removeItem(item.id)} className="text-red-400 text-sm">
                  <span className="material-symbols-outlined text-lg">delete</span>
                </button>
              </div>
            </div>
          </div>
        ))}
      </div>

      {/* Coupon */}
      <div className="bg-white rounded-2xl p-4 mb-4">
        <p className="font-semibold text-sm mb-2">Apply Coupon</p>
        {/* Chips */}
        <div className="flex gap-2 overflow-x-auto scrollbar-hide mb-3">
          {AVAILABLE_COUPONS.map(c => (
            <button key={c.code} onClick={() => { setCouponInput(c.code); applyCoupon(c.code); }}
              className={`shrink-0 text-xs px-3 py-1.5 rounded-full border font-medium
                ${appliedCoupon?.code === c.code ? 'bg-primary/10 border-primary text-primary' : 'border-gray-200 text-gray-600'}`}>
              {c.code}
            </button>
          ))}
        </div>
        <div className="flex gap-2">
          <input
            value={couponInput}
            onChange={e => setCouponInput(e.target.value.toUpperCase())}
            placeholder="Enter coupon code"
            className="flex-1 px-3 py-2 text-sm border border-gray-200 rounded-xl outline-none focus:border-primary"
          />
          <button onClick={() => applyCoupon()} disabled={couponLoading}
            className="bg-primary text-white px-4 py-2 rounded-xl text-sm font-semibold disabled:opacity-60">
            {couponLoading ? '…' : 'Apply'}
          </button>
        </div>
        {appliedCoupon && (
          <div className="flex items-center justify-between mt-2 bg-emerald-50 rounded-xl px-3 py-2">
            <p className="text-xs text-emerald-700 font-medium">
              🎉 {appliedCoupon.code} — Saving ₹{appliedCoupon.discount}
            </p>
            <button onClick={() => { setAppliedCoupon(null); setCouponInput(''); }} className="text-gray-400 text-xs">✕</button>
          </div>
        )}
      </div>

      {/* Price breakdown */}
      <div className="bg-white rounded-2xl p-4 mb-5">
        <p className="font-semibold text-sm mb-3">Price Details</p>
        <div className="space-y-2 text-sm">
          <div className="flex justify-between">
            <span className="text-gray-500">MRP Total</span>
            <span>₹{mrpTotal.toLocaleString()}</span>
          </div>
          <div className="flex justify-between text-emerald-600">
            <span>Product Discount</span>
            <span>−₹{discount.toLocaleString()}</span>
          </div>
          {couponDiscount > 0 && (
            <div className="flex justify-between text-emerald-600">
              <span>Coupon ({appliedCoupon?.code})</span>
              <span>−₹{couponDiscount}</span>
            </div>
          )}
          <div className="flex justify-between">
            <span className="text-gray-500">Delivery</span>
            <span className={delivery === 0 ? 'text-emerald-600 font-medium' : ''}>
              {delivery === 0 ? 'FREE' : `₹${delivery}`}
            </span>
          </div>
          <div className="border-t border-gray-100 pt-2 flex justify-between font-bold text-base">
            <span>Total</span>
            <span>₹{total.toLocaleString()}</span>
          </div>
          {(discount + couponDiscount) > 0 && (
            <p className="text-emerald-600 text-xs font-medium text-right">
              You save ₹{(discount + couponDiscount).toLocaleString()}!
            </p>
          )}
        </div>
      </div>

      <button
        onClick={checkout}
        className="w-full bg-primary text-white py-4 rounded-2xl font-bold text-base"
      >
        Proceed to Checkout · ₹{total.toLocaleString()}
      </button>
    </div>
  );
}
