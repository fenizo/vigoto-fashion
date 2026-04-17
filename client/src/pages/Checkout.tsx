import { useState, useEffect, useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import { cartApi, ordersApi, addressesApi } from '../api/client';
import type { CartItem, Address, Coupon } from '../types';
import { useApp } from '../context/AppContext';

declare global { interface Window { QRCode: any; } }

const STEPS = ['Address', 'Review', 'Payment', 'Done'];
const INDIA_STATES = ['Andhra Pradesh','Assam','Bihar','Chhattisgarh','Delhi','Goa','Gujarat','Haryana','Himachal Pradesh','Jammu & Kashmir','Jharkhand','Karnataka','Kerala','Madhya Pradesh','Maharashtra','Manipur','Meghalaya','Mizoram','Nagaland','Odisha','Punjab','Rajasthan','Sikkim','Tamil Nadu','Telangana','Tripura','Uttar Pradesh','Uttarakhand','West Bengal'];

function loadQRScript(): Promise<void> {
  return new Promise(resolve => {
    if (window.QRCode) { resolve(); return; }
    const s = document.createElement('script');
    s.src = 'https://cdnjs.cloudflare.com/ajax/libs/qrcodejs/1.0.0/qrcode.min.js';
    s.onload = () => resolve();
    document.head.appendChild(s);
  });
}

export default function Checkout() {
  const navigate = useNavigate();
  const { showToast, refreshCart } = useApp();
  const [step, setStep] = useState(0);
  const [items, setItems] = useState<CartItem[]>([]);
  const [addresses, setAddresses] = useState<Address[]>([]);
  const [selectedAddr, setSelectedAddr] = useState<Address | null>(null);
  const [showAddrForm, setShowAddrForm] = useState(false);
  const [txnId, setTxnId] = useState('');
  const [orderId, setOrderId] = useState('');
  const [placing, setPlacing] = useState(false);
  const qrRef = useRef<HTMLDivElement>(null);

  const coupon: Coupon | null = (() => {
    try { const c = sessionStorage.getItem('vgt_coupon'); return c ? JSON.parse(c) : null; } catch { return null; }
  })();

  const [addrForm, setAddrForm] = useState<Omit<Address, 'id'>>({
    name: '', phone: '', line1: '', line2: '', city: '', state: 'Tamil Nadu', pincode: '', is_default: false
  });

  useEffect(() => {
    const load = async () => {
      const [cRes, aRes] = await Promise.all([cartApi.get(), addressesApi.getAll()]);
      if (cRes.data.ok) setItems(cRes.data.data || []);
      if (aRes.data.ok) {
        setAddresses(aRes.data.data || []);
        const def = (aRes.data.data || []).find(a => a.is_default);
        if (def) setSelectedAddr(def);
      }
    };
    load();
  }, []);

  // Build QR when step 2
  useEffect(() => {
    if (step !== 2) return;
    const build = async () => {
      await loadQRScript();
      if (!qrRef.current || !window.QRCode) return;
      qrRef.current.innerHTML = '';
      const upiUrl = `upi://pay?pa=merchant@ybl&pn=Vigoto%20Fashion&am=${total.toFixed(2)}&cu=INR&tn=Order%20Payment`;
      new window.QRCode(qrRef.current, { text: upiUrl, width: 200, height: 200, colorDark: '#1a1a1a', colorLight: '#ffffff' });
    };
    build();
  }, [step]);

  const saveAddress = async () => {
    const { name, phone, line1, city, state, pincode } = addrForm;
    if (!name || !phone || !line1 || !city || !state || !pincode) {
      showToast('Please fill all required fields', 'error'); return;
    }
    try {
      const res = await addressesApi.create(addrForm);
      if (res.data.ok) {
        const newAddr = { ...addrForm, id: res.data.data?.id };
        setAddresses(prev => [...prev, newAddr]);
        setSelectedAddr(newAddr);
        setShowAddrForm(false);
        showToast('Address saved');
      }
    } catch { showToast('Failed to save address', 'error'); }
  };

  const placeOrder = async () => {
    if (!selectedAddr) { showToast('Please select an address', 'error'); return; }
    setPlacing(true);
    try {
      const res = await ordersApi.create({
        items: items.map(i => ({
          productId: i.product_id,
          name: i.name,
          image: i.image,
          price: i.price,
          size: i.size,
          qty: i.qty
        })),
        address: selectedAddr,
        coupon: coupon ? { code: coupon.code, discount: coupon.discount || 0 } : undefined,
        subtotal,
        discount: mrpTotal - subtotal,
        delivery,
        total,
        paymentMethod: 'UPI',
        paymentId: txnId || undefined
      });
      if (res.data.ok && res.data.data) {
        setOrderId(res.data.data.id);
        await refreshCart();
        sessionStorage.removeItem('vgt_coupon');
        setStep(3);
      }
    } catch (e: any) {
      showToast(e.response?.data?.message || 'Failed to place order', 'error');
    }
    setPlacing(false);
  };

  const subtotal = items.reduce((s, i) => s + i.price * i.qty, 0);
  const mrpTotal = items.reduce((s, i) => s + i.mrp * i.qty, 0);
  const couponDiscount = coupon?.discount || 0;
  const delivery = subtotal > 999 ? 0 : 99;
  const total = subtotal - couponDiscount + delivery;

  const openUpiApp = (app: string) => {
    const upiUrl = `upi://pay?pa=merchant@ybl&pn=Vigoto%20Fashion&am=${total.toFixed(2)}&cu=INR`;
    const appUrls: Record<string, string> = {
      gpay: `gpay://upi/pay?pa=merchant@ybl&pn=Vigoto&am=${total.toFixed(2)}&cu=INR`,
      phonepe: `phonepe://pay?pa=merchant@ybl&pn=Vigoto&am=${total.toFixed(2)}&cu=INR`,
      paytm: `paytmmp://pay?pa=merchant@ybl&pn=Vigoto&am=${total.toFixed(2)}&cu=INR`,
    };
    window.location.href = appUrls[app] || upiUrl;
  };

  return (
    <div className="max-w-screen-md mx-auto px-4 py-4">
      {/* Stepper */}
      <div className="flex items-center mb-6">
        {STEPS.map((s, i) => (
          <div key={s} className="flex items-center flex-1 last:flex-none">
            <div className={`w-7 h-7 rounded-full flex items-center justify-center text-xs font-bold shrink-0
              ${i < step ? 'bg-primary text-white' : i === step ? 'bg-primary text-white' : 'bg-gray-100 text-gray-400'}`}>
              {i < step ? <span className="material-symbols-outlined text-sm">check</span> : i + 1}
            </div>
            <span className={`text-xs ml-1 font-medium ${i === step ? 'text-primary' : 'text-gray-400'}`}>{s}</span>
            {i < STEPS.length - 1 && <div className={`h-0.5 flex-1 mx-2 ${i < step ? 'bg-primary' : 'bg-gray-100'}`} />}
          </div>
        ))}
      </div>

      {/* Step 0: Address */}
      {step === 0 && (
        <div>
          <h2 className="font-serif text-lg font-semibold mb-4">Delivery Address</h2>
          {addresses.map(addr => (
            <div key={addr.id}
              onClick={() => setSelectedAddr(addr)}
              className={`bg-white rounded-2xl p-4 mb-3 border-2 cursor-pointer transition-colors
                ${selectedAddr?.id === addr.id ? 'border-primary' : 'border-transparent'}`}>
              <div className="flex items-start gap-2">
                <div className={`w-5 h-5 rounded-full border-2 mt-0.5 flex items-center justify-center shrink-0
                  ${selectedAddr?.id === addr.id ? 'border-primary' : 'border-gray-300'}`}>
                  {selectedAddr?.id === addr.id && <div className="w-2.5 h-2.5 bg-primary rounded-full" />}
                </div>
                <div>
                  <p className="font-semibold text-sm">{addr.name} · {addr.phone}</p>
                  <p className="text-sm text-gray-500 mt-0.5">{addr.line1}{addr.line2 ? ', ' + addr.line2 : ''}</p>
                  <p className="text-sm text-gray-500">{addr.city}, {addr.state} — {addr.pincode}</p>
                </div>
              </div>
            </div>
          ))}

          {showAddrForm ? (
            <div className="bg-white rounded-2xl p-4 mb-4">
              <h3 className="font-semibold text-sm mb-3">New Address</h3>
              <div className="space-y-3">
                {[
                  { field: 'name', label: 'Full Name *', type: 'text' },
                  { field: 'phone', label: 'Phone Number *', type: 'tel' },
                  { field: 'line1', label: 'Address Line 1 *', type: 'text' },
                  { field: 'line2', label: 'Address Line 2', type: 'text' },
                  { field: 'city', label: 'City *', type: 'text' },
                  { field: 'pincode', label: 'Pincode *', type: 'text' },
                ].map(f => (
                  <input key={f.field} type={f.type} placeholder={f.label}
                    value={(addrForm as any)[f.field] || ''}
                    onChange={e => setAddrForm(prev => ({ ...prev, [f.field]: e.target.value }))}
                    className="w-full px-3 py-2.5 text-sm border border-gray-200 rounded-xl outline-none focus:border-primary"
                  />
                ))}
                <select value={addrForm.state}
                  onChange={e => setAddrForm(prev => ({ ...prev, state: e.target.value }))}
                  className="w-full px-3 py-2.5 text-sm border border-gray-200 rounded-xl outline-none focus:border-primary">
                  {INDIA_STATES.map(s => <option key={s}>{s}</option>)}
                </select>
              </div>
              <div className="flex gap-2 mt-3">
                <button onClick={() => setShowAddrForm(false)}
                  className="flex-1 py-2.5 border border-gray-200 rounded-xl text-sm text-gray-600">Cancel</button>
                <button onClick={saveAddress}
                  className="flex-1 py-2.5 bg-primary text-white rounded-xl text-sm font-semibold">Save</button>
              </div>
            </div>
          ) : (
            <button onClick={() => setShowAddrForm(true)}
              className="w-full py-3 border-2 border-dashed border-gray-200 rounded-2xl text-sm text-gray-500 mb-4 flex items-center justify-center gap-2">
              <span className="material-symbols-outlined text-lg">add</span>
              Add New Address
            </button>
          )}

          <button onClick={() => { if (!selectedAddr) { showToast('Please select an address', 'error'); return; } setStep(1); }}
            className="w-full bg-primary text-white py-4 rounded-2xl font-bold">
            Continue to Review
          </button>
        </div>
      )}

      {/* Step 1: Review */}
      {step === 1 && (
        <div>
          <h2 className="font-serif text-lg font-semibold mb-4">Order Review</h2>
          <div className="bg-white rounded-2xl p-4 mb-4">
            {items.map(item => (
              <div key={item.id} className="flex gap-3 py-3 border-b border-gray-50 last:border-0">
                <img src={item.image || '/placeholder.jpg'} alt={item.name}
                  className="w-14 h-16 object-cover rounded-xl shrink-0" />
                <div className="flex-1">
                  <p className="text-sm font-medium leading-snug line-clamp-1">{item.name}</p>
                  <p className="text-xs text-gray-400">Size: {item.size} · Qty: {item.qty}</p>
                  <p className="text-sm font-bold mt-1">₹{(item.price * item.qty).toLocaleString()}</p>
                </div>
              </div>
            ))}
          </div>

          {/* Address summary */}
          {selectedAddr && (
            <div className="bg-white rounded-2xl p-4 mb-4">
              <p className="text-xs text-gray-400 mb-1">Delivering to</p>
              <p className="text-sm font-semibold">{selectedAddr.name}</p>
              <p className="text-sm text-gray-600">{selectedAddr.line1}, {selectedAddr.city} — {selectedAddr.pincode}</p>
            </div>
          )}

          {/* Price */}
          <div className="bg-white rounded-2xl p-4 mb-5">
            <div className="space-y-2 text-sm">
              <div className="flex justify-between"><span className="text-gray-500">Subtotal</span><span>₹{subtotal.toLocaleString()}</span></div>
              {couponDiscount > 0 && <div className="flex justify-between text-emerald-600"><span>Coupon ({coupon?.code})</span><span>−₹{couponDiscount}</span></div>}
              <div className="flex justify-between"><span className="text-gray-500">Delivery</span><span className={delivery === 0 ? 'text-emerald-600' : ''}>{delivery === 0 ? 'FREE' : `₹${delivery}`}</span></div>
              <div className="border-t border-gray-100 pt-2 flex justify-between font-bold text-base">
                <span>Total</span><span>₹{total.toLocaleString()}</span>
              </div>
            </div>
          </div>

          <div className="flex gap-3">
            <button onClick={() => setStep(0)} className="flex-1 py-3 border border-gray-200 rounded-2xl text-sm">Back</button>
            <button onClick={() => setStep(2)} className="flex-1 bg-primary text-white py-3 rounded-2xl font-bold">Pay ₹{total.toLocaleString()}</button>
          </div>
        </div>
      )}

      {/* Step 2: Payment */}
      {step === 2 && (
        <div>
          <h2 className="font-serif text-lg font-semibold mb-4">Payment</h2>
          <div className="bg-white rounded-2xl p-5 mb-4 text-center">
            <p className="text-sm text-gray-500 mb-3">Scan with any UPI app</p>
            <div ref={qrRef} className="inline-block p-3 border border-gray-100 rounded-2xl mb-3" />
            <p className="text-xs text-gray-400 mb-1">UPI ID: <strong>merchant@ybl</strong></p>
            <p className="font-bold text-lg text-primary">₹{total.toLocaleString()}</p>
          </div>

          <div className="bg-white rounded-2xl p-4 mb-4">
            <p className="text-sm font-medium mb-3 text-center">Or pay with</p>
            <div className="grid grid-cols-3 gap-3">
              {[
                { id: 'gpay', label: 'Google Pay', emoji: '💳' },
                { id: 'phonepe', label: 'PhonePe', emoji: '📱' },
                { id: 'paytm', label: 'Paytm', emoji: '💰' },
              ].map(app => (
                <button key={app.id} onClick={() => openUpiApp(app.id)}
                  className="flex flex-col items-center gap-1 py-3 border border-gray-200 rounded-xl hover:border-primary transition-colors">
                  <span className="text-2xl">{app.emoji}</span>
                  <span className="text-xs text-gray-600 font-medium">{app.label}</span>
                </button>
              ))}
            </div>
          </div>

          <div className="bg-white rounded-2xl p-4 mb-5">
            <p className="text-sm font-medium mb-2">Enter Transaction ID</p>
            <input
              value={txnId}
              onChange={e => setTxnId(e.target.value)}
              placeholder="12-digit UPI transaction ID"
              className="w-full px-3 py-2.5 text-sm border border-gray-200 rounded-xl outline-none focus:border-primary"
            />
            <p className="text-xs text-gray-400 mt-1">Enter the txn ID from your UPI app after payment</p>
          </div>

          <div className="flex gap-3">
            <button onClick={() => setStep(1)} className="flex-1 py-3 border border-gray-200 rounded-2xl text-sm">Back</button>
            <button onClick={placeOrder} disabled={placing}
              className="flex-1 bg-primary text-white py-3 rounded-2xl font-bold disabled:opacity-60">
              {placing ? 'Placing…' : 'Confirm Order'}
            </button>
          </div>
        </div>
      )}

      {/* Step 3: Success */}
      {step === 3 && (
        <div className="text-center py-8">
          <div className="w-20 h-20 bg-emerald-50 rounded-full flex items-center justify-center mx-auto mb-4">
            <span className="material-symbols-outlined text-4xl text-emerald-500" style={{ fontVariationSettings: "'FILL' 1" }}>check_circle</span>
          </div>
          <h2 className="font-serif text-2xl font-semibold mb-2">Order Placed!</h2>
          <p className="text-gray-500 mb-1">Order ID: <strong className="text-gray-800">{orderId}</strong></p>
          <p className="text-sm text-gray-400 mb-8">We'll notify you once your order is shipped</p>
          <div className="flex gap-3 justify-center">
            <button onClick={() => navigate('/profile')}
              className="px-6 py-3 border border-gray-200 rounded-2xl text-sm font-medium">View Orders</button>
            <button onClick={() => navigate('/')}
              className="px-6 py-3 bg-primary text-white rounded-2xl text-sm font-semibold">Continue Shopping</button>
          </div>
        </div>
      )}
    </div>
  );
}
