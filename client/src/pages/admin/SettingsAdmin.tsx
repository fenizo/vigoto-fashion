import { useState, useEffect, useRef } from 'react';
import { useApp } from '../../context/AppContext';
import { uploadApi } from '../../api/client';

export default function SettingsAdmin() {
  const { showToast } = useApp();
  const [settings, setSettings] = useState<Record<string, string>>({});
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [logoUploading, setLogoUploading] = useState(false);
  const logoRef = useRef<HTMLInputElement>(null);

  const load = async () => {
    setLoading(true);
    try {
      const r = await fetch('/api/settings');
      const d = await r.json();
      if (d.ok) setSettings(d.data);
    } catch {}
    setLoading(false);
  };
  useEffect(() => { load(); }, []);

  const set = (key: string, value: string) => setSettings(p => ({ ...p, [key]: value }));

  const save = async () => {
    setSaving(true);
    try {
      const r = await fetch('/api/settings', {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${localStorage.getItem('vgt_token')}` },
        body: JSON.stringify(settings),
      });
      const d = await r.json();
      if (d.ok) showToast('Settings saved'); else showToast(d.message || 'Error', 'error');
    } catch { showToast('Error saving', 'error'); }
    setSaving(false);
  };

  const handleLogoUpload = async (file: File) => {
    setLogoUploading(true);
    try {
      const { url } = await uploadApi.uploadFile(file);
      set('logo_url', url);
    } catch { showToast('Upload failed', 'error'); }
    setLogoUploading(false);
  };

  if (loading) return <div className="h-48 bg-white rounded-2xl animate-shimmer" />;

  return (
    <div className="max-w-screen-sm">
      <h1 className="font-serif text-2xl font-semibold mb-6">Site Settings</h1>

      <div className="space-y-4">
        {/* Logo */}
        <div className="bg-white rounded-2xl p-5">
          <h2 className="font-semibold mb-3 flex items-center gap-2">
            <span className="material-symbols-outlined text-primary">image</span> Logo
          </h2>
          <div className="flex items-center gap-4">
            <div className="w-24 h-16 border-2 border-dashed border-gray-200 rounded-xl flex items-center justify-center overflow-hidden cursor-pointer hover:border-primary/50"
              onClick={() => logoRef.current?.click()}>
              <input ref={logoRef} type="file" accept="image/*" className="hidden"
                onChange={e => e.target.files?.[0] && handleLogoUpload(e.target.files[0])} />
              {settings.logo_url ? (
                <img src={settings.logo_url} alt="Logo" className="w-full h-full object-contain p-1" />
              ) : logoUploading ? (
                <div className="w-5 h-5 border-2 border-primary border-t-transparent rounded-full animate-spin" />
              ) : (
                <span className="material-symbols-outlined text-gray-300 text-2xl">upload</span>
              )}
            </div>
            <div className="flex-1">
              <p className="text-sm font-medium mb-1">Upload Logo</p>
              <p className="text-xs text-gray-400">PNG or SVG recommended · Appears in header</p>
              <input value={settings.logo_url || ''} onChange={e => set('logo_url', e.target.value)}
                placeholder="Or paste image URL"
                className="mt-2 w-full px-3 py-2 border border-gray-200 rounded-xl text-xs outline-none focus:border-primary" />
            </div>
          </div>
        </div>

        {/* Announcement Bar */}
        <div className="bg-white rounded-2xl p-5">
          <h2 className="font-semibold mb-3 flex items-center gap-2">
            <span className="material-symbols-outlined text-primary">campaign</span> Announcement Bar
          </h2>
          <label className="flex items-center gap-2 mb-3 cursor-pointer">
            <input type="checkbox" checked={settings.announcement_active === '1'}
              onChange={e => set('announcement_active', e.target.checked ? '1' : '0')}
              className="accent-primary w-4 h-4" />
            <span className="text-sm font-medium">Show announcement bar</span>
          </label>
          <textarea value={settings.announcement || ''} onChange={e => set('announcement', e.target.value)}
            rows={2} placeholder="🚚 Same Day Free Delivery in Madurai | Free Shipping above ₹999"
            className="w-full px-3 py-2.5 border border-gray-200 rounded-xl text-sm outline-none focus:border-primary resize-none" />
          {settings.announcement_active === '1' && (
            <div className="mt-2 bg-primary/10 border border-primary/20 rounded-lg px-3 py-2 text-sm text-primary text-center">
              {settings.announcement || 'Preview…'}
            </div>
          )}
        </div>

        {/* Site Info */}
        <div className="bg-white rounded-2xl p-5">
          <h2 className="font-semibold mb-3 flex items-center gap-2">
            <span className="material-symbols-outlined text-primary">storefront</span> Store Info
          </h2>
          <div className="space-y-3">
            <div>
              <label className="text-xs font-semibold text-gray-500 mb-1 block">Site Name</label>
              <input value={settings.site_name || ''} onChange={e => set('site_name', e.target.value)}
                placeholder="Vigoto Fashion"
                className="w-full px-3 py-2.5 border border-gray-200 rounded-xl text-sm outline-none focus:border-primary" />
            </div>
            <div>
              <label className="text-xs font-semibold text-gray-500 mb-1 block">UPI ID (for payments)</label>
              <input value={settings.upi_id || ''} onChange={e => set('upi_id', e.target.value)}
                placeholder="yourname@upi"
                className="w-full px-3 py-2.5 border border-gray-200 rounded-xl text-sm outline-none focus:border-primary" />
            </div>
          </div>
        </div>

        <button onClick={save} disabled={saving}
          className="w-full py-3 bg-primary text-white rounded-2xl font-semibold disabled:opacity-60">
          {saving ? 'Saving…' : 'Save All Settings'}
        </button>
      </div>
    </div>
  );
}
