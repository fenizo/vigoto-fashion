import { useState, useEffect } from 'react';
import { useApp } from '../../context/AppContext';

const COLORS = [
  { label: 'Pink', value: 'from-rose-100 to-pink-50' },
  { label: 'Amber', value: 'from-amber-100 to-yellow-50' },
  { label: 'Purple', value: 'from-purple-100 to-violet-50' },
  { label: 'Red', value: 'from-red-100 to-rose-50' },
  { label: 'Teal', value: 'from-teal-100 to-cyan-50' },
  { label: 'Blue', value: 'from-blue-100 to-sky-50' },
  { label: 'Green', value: 'from-green-100 to-emerald-50' },
  { label: 'Orange', value: 'from-orange-100 to-amber-50' },
  { label: 'Gray', value: 'from-gray-100 to-gray-50' },
];

const EMPTY = { name: '', icon: '🛍️', color: 'from-rose-100 to-pink-50', sort_order: 0, active: true };

export default function CategoriesAdmin() {
  const { showToast } = useApp();
  const [categories, setCategories] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [modal, setModal] = useState<{ open: boolean; editing: any | null }>({ open: false, editing: null });
  const [form, setForm] = useState(EMPTY);
  const [saving, setSaving] = useState(false);

  const load = async () => {
    setLoading(true);
    try {
      const r = await fetch('/api/categories/admin', { headers: { Authorization: `Bearer ${localStorage.getItem('vgt_token')}` } });
      const d = await r.json();
      if (d.ok) setCategories(d.data);
    } catch {}
    setLoading(false);
  };
  useEffect(() => { load(); }, []);

  const openCreate = () => { setForm({ ...EMPTY }); setModal({ open: true, editing: null }); };
  const openEdit = (c: any) => { setForm({ ...c, active: !!c.active }); setModal({ open: true, editing: c }); };

  const save = async () => {
    if (!form.name) { showToast('Name required', 'error'); return; }
    setSaving(true);
    try {
      const token = localStorage.getItem('vgt_token');
      const url = modal.editing ? `/api/categories/admin/${modal.editing.id}` : '/api/categories/admin';
      const method = modal.editing ? 'PUT' : 'POST';
      const r = await fetch(url, { method, headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` }, body: JSON.stringify(form) });
      const d = await r.json();
      if (d.ok) { showToast(modal.editing ? 'Category updated' : 'Category created'); setModal({ open: false, editing: null }); load(); }
      else showToast(d.message || 'Error', 'error');
    } catch { showToast('Error saving', 'error'); }
    setSaving(false);
  };

  const del = async (id: number) => {
    if (!confirm('Delete this category?')) return;
    try {
      const r = await fetch(`/api/categories/admin/${id}`, { method: 'DELETE', headers: { Authorization: `Bearer ${localStorage.getItem('vgt_token')}` } });
      const d = await r.json();
      if (d.ok) { showToast('Deleted'); load(); } else showToast(d.message, 'error');
    } catch {}
  };

  return (
    <div className="max-w-screen-md">
      <div className="flex items-center justify-between mb-5">
        <h1 className="font-serif text-2xl font-semibold">Categories ({categories.length})</h1>
        <button onClick={openCreate}
          className="bg-primary text-white px-4 py-2 rounded-xl text-sm font-semibold flex items-center gap-1">
          <span className="material-symbols-outlined text-lg">add</span> Add Category
        </button>
      </div>

      {loading ? (
        <div className="space-y-2">{[1,2,3].map(i => <div key={i} className="h-16 bg-white rounded-xl animate-shimmer" />)}</div>
      ) : (
        <div className="space-y-2">
          {categories.map(c => (
            <div key={c.id} className="bg-white rounded-2xl p-4 flex items-center gap-4">
              <div className={`w-12 h-12 rounded-xl bg-gradient-to-br ${c.color} flex items-center justify-center text-2xl shrink-0`}>
                {c.icon}
              </div>
              <div className="flex-1">
                <p className="font-semibold">{c.name}</p>
                <p className="text-xs text-gray-400">{c.product_count} products · Order #{c.sort_order}</p>
              </div>
              <span className={`text-xs px-2 py-0.5 rounded-full ${c.active ? 'bg-emerald-50 text-emerald-700' : 'bg-gray-100 text-gray-500'}`}>
                {c.active ? 'Visible' : 'Hidden'}
              </span>
              <div className="flex gap-1">
                <button onClick={() => openEdit(c)} className="p-1.5 hover:bg-gray-100 rounded-lg">
                  <span className="material-symbols-outlined text-base text-gray-500">edit</span>
                </button>
                <button onClick={() => del(c.id)} className="p-1.5 hover:bg-red-50 rounded-lg">
                  <span className="material-symbols-outlined text-base text-red-400">delete</span>
                </button>
              </div>
            </div>
          ))}
        </div>
      )}

      {modal.open && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
          <div className="bg-white rounded-3xl w-full max-w-sm p-6">
            <div className="flex items-center justify-between mb-4">
              <h2 className="font-semibold text-lg">{modal.editing ? 'Edit Category' : 'Add Category'}</h2>
              <button onClick={() => setModal({ open: false, editing: null })}><span className="material-symbols-outlined">close</span></button>
            </div>
            <div className="space-y-3">
              <input value={form.name} onChange={e => setForm(p => ({ ...p, name: e.target.value }))}
                placeholder="Category name *"
                className="w-full px-3 py-2.5 border border-gray-200 rounded-xl text-sm outline-none focus:border-primary" />
              <div className="flex gap-3">
                <input value={form.icon} onChange={e => setForm(p => ({ ...p, icon: e.target.value }))}
                  placeholder="Icon emoji"
                  className="w-24 px-3 py-2.5 border border-gray-200 rounded-xl text-sm text-center text-2xl outline-none focus:border-primary" />
                <input type="number" value={form.sort_order} onChange={e => setForm(p => ({ ...p, sort_order: +e.target.value }))}
                  placeholder="Sort order"
                  className="flex-1 px-3 py-2.5 border border-gray-200 rounded-xl text-sm outline-none focus:border-primary" />
              </div>
              <div>
                <p className="text-xs font-semibold text-gray-500 mb-1.5">Card Color</p>
                <div className="grid grid-cols-3 gap-2">
                  {COLORS.map(c => (
                    <button key={c.value} type="button" onClick={() => setForm(p => ({ ...p, color: c.value }))}
                      className={`h-10 rounded-xl bg-gradient-to-br ${c.value} border-2 transition-colors text-xs font-medium
                        ${form.color === c.value ? 'border-primary' : 'border-transparent'}`}>
                      {c.label}
                    </button>
                  ))}
                </div>
              </div>
              {/* Preview */}
              <div className={`p-3 rounded-xl bg-gradient-to-br ${form.color} flex items-center gap-2`}>
                <span className="text-2xl">{form.icon}</span>
                <span className="font-semibold text-sm">{form.name || 'Category Name'}</span>
              </div>
              <label className="flex items-center gap-2 cursor-pointer">
                <input type="checkbox" checked={form.active} onChange={e => setForm(p => ({ ...p, active: e.target.checked }))} className="accent-primary w-4 h-4" />
                <span className="text-sm">Visible to customers</span>
              </label>
            </div>
            <div className="flex gap-3 mt-4">
              <button onClick={() => setModal({ open: false, editing: null })} className="flex-1 py-2.5 border border-gray-200 rounded-xl text-sm">Cancel</button>
              <button onClick={save} disabled={saving} className="flex-1 py-2.5 bg-primary text-white rounded-xl text-sm font-semibold disabled:opacity-60">
                {saving ? 'Saving…' : modal.editing ? 'Update' : 'Create'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
