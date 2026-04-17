import { useState, useEffect } from 'react';
import { adminApi } from '../../api/client';
import type { Order } from '../../types';
import { useApp } from '../../context/AppContext';

const STATUSES = ['all', 'processing', 'shipped', 'delivered', 'cancelled'];
const STATUS_COLORS: Record<string, string> = {
  processing: 'bg-amber-50 text-amber-700',
  shipped: 'bg-blue-50 text-blue-700',
  delivered: 'bg-emerald-50 text-emerald-700',
  cancelled: 'bg-red-50 text-red-700',
};

export default function OrdersAdmin() {
  const { showToast } = useApp();
  const [orders, setOrders] = useState<Order[]>([]);
  const [loading, setLoading] = useState(true);
  const [statusFilter, setStatusFilter] = useState('all');
  const [selected, setSelected] = useState<Order | null>(null);
  const [updating, setUpdating] = useState('');

  const load = async (status?: string) => {
    setLoading(true);
    try {
      const res = await adminApi.getOrders(status === 'all' ? undefined : status);
      if (res.data.ok) setOrders(res.data.data || []);
    } catch {}
    setLoading(false);
  };

  useEffect(() => { load(statusFilter); }, [statusFilter]);

  const updateStatus = async (orderId: string, status: string) => {
    setUpdating(orderId);
    try {
      await adminApi.updateOrderStatus(orderId, status);
      showToast('Status updated');
      load(statusFilter);
      if (selected?.id === orderId) setSelected(prev => prev ? { ...prev, status: status as any } : null);
    } catch { showToast('Failed to update', 'error'); }
    setUpdating('');
  };

  return (
    <div className="max-w-screen-lg">
      <h1 className="font-serif text-2xl font-semibold mb-5">Orders</h1>

      {/* Status filters */}
      <div className="flex gap-2 overflow-x-auto scrollbar-hide mb-4">
        {STATUSES.map(s => (
          <button key={s} onClick={() => setStatusFilter(s)}
            className={`shrink-0 px-4 py-1.5 rounded-full text-sm font-medium capitalize transition-colors
              ${statusFilter === s ? 'bg-primary text-white' : 'bg-white text-gray-600 border border-gray-200'}`}>
            {s}
          </button>
        ))}
      </div>

      {loading ? (
        <div className="space-y-2">{[1,2,3].map(i => <div key={i} className="h-16 bg-white rounded-xl animate-shimmer" />)}</div>
      ) : (
        <div className="bg-white rounded-2xl overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead className="bg-gray-50 text-xs text-gray-500 uppercase tracking-wide">
                <tr>
                  <th className="px-4 py-3 text-left">Order ID</th>
                  <th className="px-4 py-3 text-left">Customer</th>
                  <th className="px-4 py-3 text-right">Total</th>
                  <th className="px-4 py-3 text-center">Items</th>
                  <th className="px-4 py-3 text-left">Date</th>
                  <th className="px-4 py-3 text-center">Status</th>
                  <th className="px-4 py-3 text-center">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-50">
                {orders.map(order => (
                  <tr key={order.id} className="hover:bg-gray-50">
                    <td className="px-4 py-3 font-mono font-medium">{order.id}</td>
                    <td className="px-4 py-3">
                      <p className="font-medium">{(order as any).user_name || 'Guest'}</p>
                      <p className="text-xs text-gray-400">{(order as any).user_email || ''}</p>
                    </td>
                    <td className="px-4 py-3 text-right font-bold">₹{Number(order.total).toLocaleString()}</td>
                    <td className="px-4 py-3 text-center">{order.items?.length || 0}</td>
                    <td className="px-4 py-3 text-xs text-gray-500">
                      {new Date(order.created_at).toLocaleDateString('en-IN')}
                    </td>
                    <td className="px-4 py-3 text-center">
                      <span className={`text-xs px-2 py-0.5 rounded-full capitalize ${STATUS_COLORS[order.status]}`}>
                        {order.status}
                      </span>
                    </td>
                    <td className="px-4 py-3 text-center">
                      <div className="flex items-center justify-center gap-1">
                        <button onClick={() => setSelected(order)} className="p-1.5 hover:bg-gray-100 rounded-lg">
                          <span className="material-symbols-outlined text-base text-gray-500">visibility</span>
                        </button>
                        <select
                          value={order.status}
                          disabled={updating === order.id}
                          onChange={e => updateStatus(order.id, e.target.value)}
                          className="text-xs border border-gray-200 rounded-lg px-2 py-1 outline-none bg-white"
                        >
                          {['processing', 'shipped', 'delivered', 'cancelled'].map(s => (
                            <option key={s} value={s}>{s}</option>
                          ))}
                        </select>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
            {!orders.length && (
              <p className="text-center text-gray-400 py-10">No orders found</p>
            )}
          </div>
        </div>
      )}

      {/* Detail modal */}
      {selected && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
          <div className="bg-white rounded-3xl w-full max-w-md max-h-[90vh] overflow-y-auto p-6">
            <div className="flex items-center justify-between mb-4">
              <h2 className="font-semibold text-lg">{selected.id}</h2>
              <button onClick={() => setSelected(null)}>
                <span className="material-symbols-outlined">close</span>
              </button>
            </div>

            <span className={`text-xs px-2 py-1 rounded-full capitalize ${STATUS_COLORS[selected.status]}`}>
              {selected.status}
            </span>

            {/* Items */}
            <div className="mt-4 space-y-3">
              {(selected.items || []).map((item, i) => (
                <div key={i} className="flex gap-3">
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
            <div className="mt-4 pt-4 border-t border-gray-100">
              <p className="text-xs text-gray-400 mb-1">Delivery Address</p>
              <p className="text-sm font-semibold">{selected.addr_name} · {selected.addr_phone}</p>
              <p className="text-sm text-gray-600">{selected.addr_line1}{selected.addr_line2 ? ', ' + selected.addr_line2 : ''}</p>
              <p className="text-sm text-gray-600">{selected.addr_city}, {selected.addr_state} — {selected.addr_pincode}</p>
            </div>

            {/* Price */}
            <div className="mt-4 pt-4 border-t border-gray-100 space-y-1 text-sm">
              <div className="flex justify-between"><span className="text-gray-500">Subtotal</span><span>₹{Number(selected.subtotal).toLocaleString()}</span></div>
              <div className="flex justify-between"><span className="text-gray-500">Discount</span><span>−₹{Number(selected.discount).toLocaleString()}</span></div>
              <div className="flex justify-between"><span className="text-gray-500">Delivery</span><span>₹{Number(selected.delivery_charge).toLocaleString()}</span></div>
              <div className="flex justify-between font-bold text-base pt-1 border-t border-gray-100">
                <span>Total</span><span>₹{Number(selected.total).toLocaleString()}</span>
              </div>
            </div>

            {/* Payment */}
            <div className="mt-3 text-xs text-gray-400">
              <span>Payment: {selected.payment_method}</span>
              {selected.payment_id && <span> · {selected.payment_id}</span>}
            </div>

            {/* Update status */}
            <div className="mt-5">
              <p className="text-sm font-medium mb-2">Update Status</p>
              <div className="grid grid-cols-2 gap-2">
                {['processing', 'shipped', 'delivered', 'cancelled'].map(s => (
                  <button key={s} onClick={() => updateStatus(selected.id, s)}
                    disabled={selected.status === s || !!updating}
                    className={`py-2 rounded-xl text-xs font-semibold capitalize transition-colors
                      ${selected.status === s ? 'bg-gray-100 text-gray-400' : `${STATUS_COLORS[s]} border border-current/20`}
                      disabled:opacity-50`}>
                    {s}
                  </button>
                ))}
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
