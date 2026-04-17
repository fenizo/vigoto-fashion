import { useState, useEffect } from 'react';
import { adminApi } from '../../api/client';
import type { Coupon } from '../../types';
import { useApp } from '../../context/AppContext';

const EMPTY: Partial<Coupon> = {
  code: '', type: 'percent', value: 0, min_order: 0, max_discount: 9999,
  usage_limit: 100, description: '', active: true, expires: ''
};

export default function CouponsAdmin() {
  const { showToast } = useApp();
  const [coupons, setCoupons] = useState<Coupon[]>([]);
  const [loading, setLoading] = useState(true);
  const [modal, setModal] = useState<{ open: boolean; editing: Coupon | null }>({ open: false, editing: null });
  const [form, setForm] = useState<Partial<Coupon>>(EMPTY);
  const [saving, setSaving] = useState(false);

  const load = async () => {
    setLoading(true);
    try {
      const res = await adminApi.getCoupons();
      if (res.data.ok) setCoupons(res.data.data || []);
    } catch {}
    setLoading(false);
  };
  useEffect(() => { load(); }, []);

  const openCreate = () => {
    setForm({ ...EMPTY });
    setModal({ open: true, editing: null });
  };
  const openEdit = (c: Coupon) => {
    setForm({ ...c, expires: c.expires?.slice(0, 10) || '' });
    setModal({ open: true, editing: c });
  };

  const save = async () => {
    if (!form.code || !form.type || !form.value || !form.expires) {
      showToast('Fill required fields', 'error'); return;
    }
    setSaving(true);
    try {
      if (modal.editing) {
        await adminApi.updateCoupon(modal.editing.id!, form);
        showToast('Coupon updated');
      } else {
        await adminApi.createCoupon(form as any);
        showToast('Coupon created');
      }
      setModal({ open: false, editing: null });
      load();
    } catch (e: any) {
      showToast(e.response?.data?.message || 'Error saving coupon', 'error');
    }
    setSaving(false);
  };

  const toggleActive = async (c: Coupon) => {
    try {
      await adminApi.updateCoupon(c.id!, { ...c, active: !c.active });
      showToast(c.active ? 'Coupon disabled' : 'Coupon enabled');
      load();
    } catch {}
  };

  const del = async (id: number) => {
    if (!confirm('Delete this coupon?')) return;
    try {
      await adminApi.deleteCoupon(id);
      showToast('Coupon deleted');
      load();
    } catch {}
  };

  return (
    <div className="max-w-screen-lg">
      <div className="flex items-center justify-between mb-5">
        <h1 className="font-serif text-2xl font-semibold">Coupons</h1>
        <button onClick={openCreate}
          className="bg-primary text-white px-4 py-2 rounded-xl text-sm font-semibold flex items-center gap-1">
          <span className="material-symbols-outlined text-lg">add</span>
          Add Coupon
        </button>
      </div>

      {loading ? (
        <div className="space-y-2">{[1,2,3].map(i => <div key={i} className="h-16 bg-white rounded-xl animate-shimmer" />)}</div>
      ) : (
        <div className="bg-white rounded-2xl overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead className="bg-gray-50 text-xs text-gray-500 uppercase tracking-wide">
                <tr>
                  <th className="px-4 py-3 text-left">Code</th>
                  <th className="px-4 py-3 text-left">Type</th>
                  <th className="px-4 py-3 text-right">Value</th>
                  <th className="px-4 py-3 text-right">Min Order</th>
                  <th className="px-4 py-3 text-center">Usage</th>
                  <th className="px-4 py-3 text-left">Expires</th>
                  <th className="px-4 py-3 text-center">Status</th>
                  <th className="px-4 py-3 text-center">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-50">
                {coupons.map(c => (
                  <tr key={c.id} className="hover:bg-gray-50">
                    <td className="px-4 py-3 font-mono font-bold text-primary">{c.code}</td>
                    <td className="px-4 py-3 capitalize">{c.type}</td>
                    <td className="px-4 py-3 text-right font-medium">
                      {c.type === 'percent' ? `${c.value}%` : `₹${c.value}`}
                    </td>
                    <td className="px-4 py-3 text-right">₹{c.min_order || 0}</td>
                    <td className="px-4 py-3 text-center">{c.used_count || 0}/{c.usage_limit}</td>
                    <td className="px-4 py-3 text-gray-500">
                      {c.expires ? new Date(c.expires).toLocaleDateString('en-IN') : '—'}
                    </td>
                    <td className="px-4 py-3 text-center">
                      <button onClick={() => toggleActive(c)}
                        className={`text-xs px-2 py-0.5 rounded-full font-medium ${c.active ? 'bg-emerald-50 text-emerald-700' : 'bg-gray-100 text-gray-500'}`}>
                        {c.active ? 'Active' : 'Inactive'}
                      </button>
                    </td>
                    <td className="px-4 py-3 text-center">
                      <div className="flex items-center justify-center gap-1">
                        <button onClick={() => openEdit(c)} className="p-1.5 hover:bg-gray-100 rounded-lg">
                          <span className="material-symbols-outlined text-base text-gray-500">edit</span>
                        </button>
                        <button onClick={() => del(c.id!)} className="p-1.5 hover:bg-red-50 rounded-lg">
                          <span className="material-symbols-outlined text-base text-red-400">delete</span>
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
            {!coupons.length && <p className="text-center text-gray-400 py-10">No coupons yet</p>}
          </div>
        </div>
      )}

      {/* Modal */}
      {modal.open && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
          <div className="bg-white rounded-3xl w-full max-w-sm p-6">
            <div className="flex items-center justify-between mb-5">
              <h2 className="font-semibold text-lg">{modal.editing ? 'Edit Coupon' : 'Add Coupon'}</h2>
              <button onClick={() => setModal({ open: false, editing: null })}>
                <span className="material-symbols-outlined">close</span>
              </button>
            </div>

            <div className="space-y-3">
              <input value={form.code || ''} onChange={e => setForm(p => ({ ...p, code: e.target.value.toUpperCase() }))}
                placeholder="Coupon Code *" className="w-full px-3 py-2.5 border border-gray-200 rounded-xl text-sm outline-none focus:border-primary font-mono" />

              <div className="grid grid-cols-2 gap-3">
                <select value={form.type} onChange={e => setForm(p => ({ ...p, type: e.target.value as any }))}
                  className="px-3 py-2.5 border border-gray-200 rounded-xl text-sm outline-none focus:border-primary">
                  <option value="percent">Percent (%)</option>
                  <option value="flat">Flat (₹)</option>
                </select>
                <input type="number" value={form.value || ''} onChange={e => setForm(p => ({ ...p, value: +e.target.value }))}
                  placeholder={form.type === 'percent' ? 'Value %' : 'Value ₹'}
                  className="px-3 py-2.5 border border-gray-200 rounded-xl text-sm outline-none focus:border-primary" />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <input type="number" value={form.min_order || ''} onChange={e => setForm(p => ({ ...p, min_order: +e.target.value }))}
                  placeholder="Min Order ₹"
                  className="px-3 py-2.5 border border-gray-200 rounded-xl text-sm outline-none focus:border-primary" />
                <input type="number" value={form.max_discount || ''} onChange={e => setForm(p => ({ ...p, max_discount: +e.target.value }))}
                  placeholder="Max Discount ₹"
                  className="px-3 py-2.5 border border-gray-200 rounded-xl text-sm outline-none focus:border-primary" />
              </div>

              <input type="number" value={form.usage_limit || ''} onChange={e => setForm(p => ({ ...p, usage_limit: +e.target.value }))}
                placeholder="Usage Limit"
                className="w-full px-3 py-2.5 border border-gray-200 rounded-xl text-sm outline-none focus:border-primary" />

              <input value={form.description || ''} onChange={e => setForm(p => ({ ...p, description: e.target.value }))}
                placeholder="Description"
                className="w-full px-3 py-2.5 border border-gray-200 rounded-xl text-sm outline-none focus:border-primary" />

              <div>
                <label className="text-xs text-gray-500 mb-1 block">Expiry Date *</label>
                <input type="date" value={form.expires || ''} onChange={e => setForm(p => ({ ...p, expires: e.target.value }))}
                  className="w-full px-3 py-2.5 border border-gray-200 rounded-xl text-sm outline-none focus:border-primary" />
              </div>

              <label className="flex items-center gap-2 cursor-pointer">
                <input type="checkbox" checked={!!form.active} onChange={e => setForm(p => ({ ...p, active: e.target.checked }))}
                  className="accent-primary" />
                <span className="text-sm">Active</span>
              </label>
            </div>

            <div className="flex gap-3 mt-5">
              <button onClick={() => setModal({ open: false, editing: null })}
                className="flex-1 py-2.5 border border-gray-200 rounded-xl text-sm">Cancel</button>
              <button onClick={save} disabled={saving}
                className="flex-1 py-2.5 bg-primary text-white rounded-xl text-sm font-semibold disabled:opacity-60">
                {saving ? 'Saving…' : modal.editing ? 'Update' : 'Create'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
