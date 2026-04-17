import { useState, useEffect, useRef } from 'react';
import { useApp } from '../../context/AppContext';
import { uploadApi } from '../../api/client';

const COLORS = [
  'from-amber-50 to-rose-100', 'from-pink-50 to-purple-100', 'from-violet-50 to-indigo-100',
  'from-rose-50 to-pink-100', 'from-teal-50 to-cyan-100', 'from-blue-50 to-sky-100',
  'from-green-50 to-emerald-100', 'from-yellow-50 to-amber-100',
];

const EMPTY = { title: '', subtitle: '', cta_text: 'Shop Now', cta_url: '/products', image_url: '', bg_color: 'from-amber-50 to-rose-100', sort_order: 0, active: true };

export default function BannersAdmin() {
  const { showToast } = useApp();
  const [banners, setBanners] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [modal, setModal] = useState<{ open: boolean; editing: any | null }>({ open: false, editing: null });
  const [form, setForm] = useState<any>(EMPTY);
  const [saving, setSaving] = useState(false);
  const [uploading, setUploading] = useState(false);
  const imgRef = useRef<HTMLInputElement>(null);

  const token = () => localStorage.getItem('vgt_token') || '';

  const load = async () => {
    setLoading(true);
    try {
      const r = await fetch('/api/banners/admin', { headers: { Authorization: `Bearer ${token()}` } });
      const d = await r.json();
      if (d.ok) setBanners(d.data);
    } catch {}
    setLoading(false);
  };
  useEffect(() => { load(); }, []);

  const handleImageUpload = async (file: File) => {
    setUploading(true);
    try {
      const { url } = await uploadApi.uploadFile(file);
      setForm((p: any) => ({ ...p, image_url: url }));
    } catch { showToast('Upload failed', 'error'); }
    setUploading(false);
  };

  const save = async () => {
    if (!form.title) { showToast('Title required', 'error'); return; }
    setSaving(true);
    try {
      const url = modal.editing ? `/api/banners/admin/${modal.editing.id}` : '/api/banners/admin';
      const method = modal.editing ? 'PUT' : 'POST';
      const r = await fetch(url, { method, headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token()}` }, body: JSON.stringify(form) });
      const d = await r.json();
      if (d.ok) { showToast(modal.editing ? 'Banner updated' : 'Banner created'); setModal({ open: false, editing: null }); load(); }
      else showToast(d.message || 'Error', 'error');
    } catch { showToast('Error saving', 'error'); }
    setSaving(false);
  };

  const del = async (id: number) => {
    if (!confirm('Delete this banner?')) return;
    try {
      await fetch(`/api/banners/admin/${id}`, { method: 'DELETE', headers: { Authorization: `Bearer ${token()}` } });
      showToast('Deleted'); load();
    } catch {}
  };

  return (
    <div className="max-w-screen-md">
      <div className="flex items-center justify-between mb-5">
        <h1 className="font-serif text-2xl font-semibold">Slider Banners ({banners.length})</h1>
        <button onClick={() => { setForm({ ...EMPTY }); setModal({ open: true, editing: null }); }}
          className="bg-primary text-white px-4 py-2 rounded-xl text-sm font-semibold flex items-center gap-1">
          <span className="material-symbols-outlined text-lg">add</span> Add Banner
        </button>
      </div>

      {loading ? (
        <div className="space-y-2">{[1,2].map(i => <div key={i} className="h-28 bg-white rounded-2xl animate-shimmer" />)}</div>
      ) : (
        <div className="space-y-3">
          {banners.map(b => (
            <div key={b.id} className={`relative rounded-2xl overflow-hidden h-28 bg-gradient-to-r ${b.bg_color} flex items-center`}>
              {b.image_url && (
                <img src={b.image_url} alt={b.title} className="absolute right-0 h-full w-1/2 object-cover opacity-80" />
              )}
              <div className="relative z-10 p-4">
                <p className="text-xs text-gray-500">{b.subtitle}</p>
                <p className="font-serif font-semibold text-lg">{b.title}</p>
                <p className="text-xs text-primary">{b.cta_text} → {b.cta_url}</p>
              </div>
              <div className="absolute top-2 right-2 flex gap-1 z-20">
                <span className={`text-xs px-1.5 py-0.5 rounded-full ${b.active ? 'bg-emerald-500 text-white' : 'bg-gray-400 text-white'}`}>
                  {b.active ? 'ON' : 'OFF'}
                </span>
                <button onClick={() => { setForm({ ...b, active: !!b.active }); setModal({ open: true, editing: b }); }}
                  className="p-1 bg-white/80 rounded-lg hover:bg-white">
                  <span className="material-symbols-outlined text-sm text-gray-600">edit</span>
                </button>
                <button onClick={() => del(b.id)} className="p-1 bg-white/80 rounded-lg hover:bg-white">
                  <span className="material-symbols-outlined text-sm text-red-400">delete</span>
                </button>
              </div>
            </div>
          ))}
        </div>
      )}

      {modal.open && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
          <div className="bg-white rounded-3xl w-full max-w-md max-h-[90vh] overflow-y-auto p-6">
            <div className="flex items-center justify-between mb-4">
              <h2 className="font-semibold text-lg">{modal.editing ? 'Edit Banner' : 'Add Banner'}</h2>
              <button onClick={() => setModal({ open: false, editing: null })}><span className="material-symbols-outlined">close</span></button>
            </div>
            <div className="space-y-3">
              <input value={form.title} onChange={e => setForm((p: any) => ({ ...p, title: e.target.value }))}
                placeholder="Title *" className="w-full px-3 py-2.5 border border-gray-200 rounded-xl text-sm outline-none focus:border-primary" />
              <input value={form.subtitle} onChange={e => setForm((p: any) => ({ ...p, subtitle: e.target.value }))}
                placeholder="Subtitle (e.g. Ethnic Arrivals)" className="w-full px-3 py-2.5 border border-gray-200 rounded-xl text-sm outline-none focus:border-primary" />
              <div className="grid grid-cols-2 gap-3">
                <input value={form.cta_text} onChange={e => setForm((p: any) => ({ ...p, cta_text: e.target.value }))}
                  placeholder="Button text" className="px-3 py-2.5 border border-gray-200 rounded-xl text-sm outline-none focus:border-primary" />
                <input value={form.cta_url} onChange={e => setForm((p: any) => ({ ...p, cta_url: e.target.value }))}
                  placeholder="/products?cat=Ethnic" className="px-3 py-2.5 border border-gray-200 rounded-xl text-sm outline-none focus:border-primary" />
              </div>

              {/* Image upload */}
              <div>
                <p className="text-xs font-semibold text-gray-500 mb-1.5">Banner Image</p>
                <div onClick={() => imgRef.current?.click()}
                  className="border-2 border-dashed border-gray-200 hover:border-primary/50 rounded-xl p-3 text-center cursor-pointer hover:bg-gray-50 transition-colors">
                  <input ref={imgRef} type="file" accept="image/*" className="hidden"
                    onChange={e => e.target.files?.[0] && handleImageUpload(e.target.files[0])} />
                  {uploading ? (
                    <div className="flex items-center justify-center gap-2 py-2 text-primary">
                      <div className="w-4 h-4 border-2 border-primary border-t-transparent rounded-full animate-spin" />
                      <span className="text-sm">Uploading…</span>
                    </div>
                  ) : form.image_url ? (
                    <img src={form.image_url} alt="" className="h-24 w-full object-cover rounded-lg" />
                  ) : (
                    <>
                      <span className="material-symbols-outlined text-2xl text-gray-300">image</span>
                      <p className="text-xs text-gray-500">Click to upload banner image</p>
                    </>
                  )}
                </div>
                {form.image_url && (
                  <input value={form.image_url} onChange={e => setForm((p: any) => ({ ...p, image_url: e.target.value }))}
                    placeholder="Or paste image URL" className="mt-2 w-full px-3 py-2 border border-gray-200 rounded-xl text-xs outline-none" />
                )}
              </div>

              {/* Background color */}
              <div>
                <p className="text-xs font-semibold text-gray-500 mb-1.5">Background Color</p>
                <div className="grid grid-cols-4 gap-2">
                  {COLORS.map(c => (
                    <button key={c} type="button" onClick={() => setForm((p: any) => ({ ...p, bg_color: c }))}
                      className={`h-9 rounded-xl bg-gradient-to-br ${c} border-2 ${form.bg_color === c ? 'border-primary' : 'border-transparent'}`} />
                  ))}
                </div>
              </div>

              {/* Preview */}
              <div className={`relative rounded-xl h-20 bg-gradient-to-r ${form.bg_color} overflow-hidden flex items-center px-4`}>
                {form.image_url && <img src={form.image_url} alt="" className="absolute right-0 h-full w-1/2 object-cover opacity-70" />}
                <div className="relative z-10">
                  <p className="text-xs text-gray-500">{form.subtitle || 'Subtitle'}</p>
                  <p className="font-serif font-semibold">{form.title || 'Title'}</p>
                </div>
              </div>

              <div className="flex gap-3">
                <input type="number" value={form.sort_order} onChange={e => setForm((p: any) => ({ ...p, sort_order: +e.target.value }))}
                  placeholder="Sort order" className="w-24 px-3 py-2 border border-gray-200 rounded-xl text-sm outline-none" />
                <label className="flex items-center gap-2 cursor-pointer">
                  <input type="checkbox" checked={form.active} onChange={e => setForm((p: any) => ({ ...p, active: e.target.checked }))} className="accent-primary w-4 h-4" />
                  <span className="text-sm">Active</span>
                </label>
              </div>
            </div>
            <div className="flex gap-3 mt-4">
              <button onClick={() => setModal({ open: false, editing: null })} className="flex-1 py-2.5 border border-gray-200 rounded-xl text-sm">Cancel</button>
              <button onClick={save} disabled={saving || uploading} className="flex-1 py-2.5 bg-primary text-white rounded-xl text-sm font-semibold disabled:opacity-60">
                {saving ? 'Saving…' : modal.editing ? 'Update' : 'Create'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
