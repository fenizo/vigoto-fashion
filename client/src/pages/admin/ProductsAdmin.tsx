import { useState, useEffect, useRef, useCallback } from 'react';
import { adminApi, uploadApi } from '../../api/client';
import type { Product } from '../../types';
import { useApp } from '../../context/AppContext';

const CATS = ['Western', 'Ethnic', 'Footwear', 'Beauty', 'Add-Ons'];
type FormState = Partial<Product> & { images: string[]; sizes: string[]; video_url?: string };

const EMPTY: FormState = {
  name: '', category: 'Western', subcategory: '', price: 0, mrp: 0,
  brand: 'Vigoto', description: '', stock: 0, featured: false, is_new: false, active: true,
  images: [], sizes: [], video_url: '',
};

// ── Image Upload Zone ─────────────────────────────────────────────────────────
function ImageUploadZone({ images, onAdd, onRemove, uploading, setUploading }: {
  images: string[];
  onAdd: (url: string) => void;
  onRemove: (i: number) => void;
  uploading: boolean;
  setUploading: (v: boolean) => void;
}) {
  const [dragOver, setDragOver] = useState(false);
  const [urlInput, setUrlInput] = useState('');
  const [tab, setTab] = useState<'upload' | 'url'>('upload');
  const inputRef = useRef<HTMLInputElement>(null);
  const { showToast } = useApp();

  const handleFiles = useCallback(async (files: FileList | null) => {
    if (!files?.length) return;
    const imageFiles = Array.from(files).filter(f => f.type.startsWith('image/'));
    if (!imageFiles.length) { showToast('Please select image files only', 'error'); return; }
    setUploading(true);
    for (const file of imageFiles) {
      try {
        const { url } = await uploadApi.uploadFile(file);
        onAdd(url);
      } catch { showToast(`Failed to upload ${file.name}`, 'error'); }
    }
    setUploading(false);
  }, [onAdd, setUploading, showToast]);

  const onDrop = (e: React.DragEvent) => {
    e.preventDefault(); setDragOver(false);
    handleFiles(e.dataTransfer.files);
  };

  return (
    <div>
      <div className="flex gap-1 mb-2">
        <button type="button" onClick={() => setTab('upload')}
          className={`px-3 py-1 text-xs rounded-lg font-medium transition-colors ${tab === 'upload' ? 'bg-primary text-white' : 'bg-gray-100 text-gray-500'}`}>
          Upload File
        </button>
        <button type="button" onClick={() => setTab('url')}
          className={`px-3 py-1 text-xs rounded-lg font-medium transition-colors ${tab === 'url' ? 'bg-primary text-white' : 'bg-gray-100 text-gray-500'}`}>
          Paste URL
        </button>
      </div>

      {tab === 'upload' ? (
        <div
          onClick={() => inputRef.current?.click()}
          onDragOver={e => { e.preventDefault(); setDragOver(true); }}
          onDragLeave={() => setDragOver(false)}
          onDrop={onDrop}
          className={`border-2 border-dashed rounded-xl p-4 text-center cursor-pointer transition-colors
            ${dragOver ? 'border-primary bg-primary/5' : 'border-gray-200 hover:border-primary/50 hover:bg-gray-50'}`}
        >
          <input ref={inputRef} type="file" multiple accept="image/*" className="hidden"
            onChange={e => handleFiles(e.target.files)} />
          {uploading ? (
            <div className="flex items-center justify-center gap-2 text-primary py-2">
              <div className="w-4 h-4 border-2 border-primary border-t-transparent rounded-full animate-spin" />
              <span className="text-sm">Uploading...</span>
            </div>
          ) : (
            <>
              <span className="material-symbols-outlined text-3xl text-gray-300">upload</span>
              <p className="text-xs text-gray-500 mt-1">Click or drag & drop images here</p>
              <p className="text-xs text-gray-400">JPG, PNG, WebP, GIF · Multiple allowed</p>
            </>
          )}
        </div>
      ) : (
        <div className="flex gap-2">
          <input value={urlInput} onChange={e => setUrlInput(e.target.value)}
            onKeyDown={e => { if (e.key === 'Enter' && urlInput.trim()) { onAdd(urlInput.trim()); setUrlInput(''); } }}
            placeholder="https://example.com/image.jpg"
            className="flex-1 px-3 py-2 border border-gray-200 rounded-xl text-sm outline-none focus:border-primary" />
          <button type="button" onClick={() => { if (urlInput.trim()) { onAdd(urlInput.trim()); setUrlInput(''); } }}
            className="bg-gray-100 hover:bg-gray-200 px-3 rounded-xl text-sm font-medium">Add</button>
        </div>
      )}

      {/* Image previews */}
      {images.length > 0 && (
        <div className="flex flex-wrap gap-2 mt-2">
          {images.map((img, i) => (
            <div key={i} className="relative group">
              <img src={img} alt={`img-${i}`}
                className="w-16 h-16 object-cover rounded-xl border border-gray-100" />
              <button type="button" onClick={() => onRemove(i)}
                className="absolute -top-1.5 -right-1.5 w-5 h-5 bg-red-500 text-white rounded-full text-xs flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity">
                ✕
              </button>
              {i === 0 && (
                <span className="absolute bottom-0 left-0 right-0 text-center text-[9px] bg-black/50 text-white rounded-b-xl py-0.5">
                  Cover
                </span>
              )}
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

// ── Video Upload Zone ─────────────────────────────────────────────────────────
function VideoUploadZone({ videoUrl, onSet, uploading, setUploading }: {
  videoUrl: string;
  onSet: (url: string) => void;
  uploading: boolean;
  setUploading: (v: boolean) => void;
}) {
  const [tab, setTab] = useState<'upload' | 'url'>('upload');
  const [urlInput, setUrlInput] = useState(videoUrl || '');
  const inputRef = useRef<HTMLInputElement>(null);
  const { showToast } = useApp();

  const handleFile = async (file: File) => {
    if (!file.type.startsWith('video/')) { showToast('Please select a video file', 'error'); return; }
    setUploading(true);
    try {
      const { url } = await uploadApi.uploadFile(file);
      onSet(url);
    } catch { showToast('Video upload failed', 'error'); }
    setUploading(false);
  };

  return (
    <div>
      <p className="text-xs font-semibold text-gray-500 mb-1.5">
        Product Video <span className="font-normal text-gray-400">(optional)</span>
      </p>
      <div className="flex gap-1 mb-2">
        <button type="button" onClick={() => setTab('upload')}
          className={`px-3 py-1 text-xs rounded-lg font-medium transition-colors ${tab === 'upload' ? 'bg-primary text-white' : 'bg-gray-100 text-gray-500'}`}>
          Upload Video
        </button>
        <button type="button" onClick={() => setTab('url')}
          className={`px-3 py-1 text-xs rounded-lg font-medium transition-colors ${tab === 'url' ? 'bg-primary text-white' : 'bg-gray-100 text-gray-500'}`}>
          Video URL
        </button>
      </div>

      {tab === 'upload' ? (
        <>
          <div onClick={() => inputRef.current?.click()}
            className="border-2 border-dashed border-gray-200 hover:border-primary/50 rounded-xl p-3 text-center cursor-pointer hover:bg-gray-50 transition-colors">
            <input ref={inputRef} type="file" accept="video/*" className="hidden"
              onChange={e => e.target.files?.[0] && handleFile(e.target.files[0])} />
            {uploading ? (
              <div className="flex items-center justify-center gap-2 text-primary">
                <div className="w-4 h-4 border-2 border-primary border-t-transparent rounded-full animate-spin" />
                <span className="text-sm">Uploading video...</span>
              </div>
            ) : (
              <>
                <span className="material-symbols-outlined text-2xl text-gray-300">videocam</span>
                <p className="text-xs text-gray-500">Click to upload video (MP4, MOV, WebM)</p>
                <p className="text-xs text-gray-400">Max 100MB</p>
              </>
            )}
          </div>
          {videoUrl && (
            <div className="mt-2 flex items-center gap-2 bg-gray-50 rounded-xl p-2">
              <span className="material-symbols-outlined text-emerald-500 text-base">check_circle</span>
              <span className="text-xs text-gray-600 flex-1 truncate">{videoUrl}</span>
              <button type="button" onClick={() => onSet('')}
                className="text-xs text-red-400 hover:text-red-600">Remove</button>
            </div>
          )}
        </>
      ) : (
        <div className="flex gap-2">
          <input value={urlInput} onChange={e => { setUrlInput(e.target.value); onSet(e.target.value); }}
            placeholder="https://example.com/video.mp4 or YouTube URL"
            className="flex-1 px-3 py-2 border border-gray-200 rounded-xl text-sm outline-none focus:border-primary" />
        </div>
      )}
    </div>
  );
}

// ── Main Component ─────────────────────────────────────────────────────────────
export default function ProductsAdmin() {
  const { showToast } = useApp();
  const [products, setProducts] = useState<Product[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [modal, setModal] = useState<{ open: boolean; editing: Product | null }>({ open: false, editing: null });
  const [form, setForm] = useState<FormState>(EMPTY);
  const [sizeInput, setSizeInput] = useState('');
  const [saving, setSaving] = useState(false);
  const [imgUploading, setImgUploading] = useState(false);
  const [vidUploading, setVidUploading] = useState(false);

  const load = async () => {
    setLoading(true);
    try {
      const res = await adminApi.getProducts();
      if (res.data.ok) setProducts(res.data.data || []);
    } catch {}
    setLoading(false);
  };
  useEffect(() => { load(); }, []);

  const openCreate = () => {
    setForm({ ...EMPTY, images: [], sizes: [] });
    setSizeInput('');
    setModal({ open: true, editing: null });
  };

  const openEdit = (p: Product) => {
    setForm({ ...p, images: p.images || [], sizes: p.sizes || [], video_url: (p as any).video_url || '' });
    setSizeInput('');
    setModal({ open: true, editing: p });
  };

  const save = async () => {
    if (!form.name || !form.category || !form.price || !form.mrp) {
      showToast('Fill required fields', 'error'); return;
    }
    setSaving(true);
    try {
      if (modal.editing) {
        await adminApi.updateProduct(modal.editing.id, form as any);
        showToast('Product updated');
      } else {
        await adminApi.createProduct(form as any);
        showToast('Product created');
      }
      setModal({ open: false, editing: null });
      load();
    } catch (e: any) {
      showToast(e.response?.data?.message || 'Error saving product', 'error');
    }
    setSaving(false);
  };

  const deactivate = async (id: number) => {
    if (!confirm('Deactivate this product?')) return;
    try {
      await adminApi.deleteProduct(id);
      showToast('Product deactivated');
      load();
    } catch {}
  };

  const filtered = products.filter(p =>
    p.name.toLowerCase().includes(search.toLowerCase()) ||
    p.category.toLowerCase().includes(search.toLowerCase())
  );

  return (
    <div className="max-w-screen-lg">
      <div className="flex items-center justify-between gap-3 mb-5">
        <h1 className="font-serif text-2xl font-semibold">Products ({products.length})</h1>
        <button onClick={openCreate}
          className="bg-primary text-white px-4 py-2 rounded-xl text-sm font-semibold flex items-center gap-1">
          <span className="material-symbols-outlined text-lg">add</span>
          Add Product
        </button>
      </div>

      <input value={search} onChange={e => setSearch(e.target.value)}
        placeholder="Search products..."
        className="w-full max-w-xs px-4 py-2 text-sm border border-gray-200 rounded-xl outline-none focus:border-primary mb-4" />

      {loading ? (
        <div className="space-y-2">{[1,2,3].map(i => <div key={i} className="h-16 bg-white rounded-xl animate-shimmer" />)}</div>
      ) : (
        <div className="bg-white rounded-2xl overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead className="bg-gray-50 text-xs text-gray-500 uppercase tracking-wide">
                <tr>
                  <th className="px-4 py-3 text-left">Product</th>
                  <th className="px-4 py-3 text-left">Category</th>
                  <th className="px-4 py-3 text-right">Price</th>
                  <th className="px-4 py-3 text-right">Stock</th>
                  <th className="px-4 py-3 text-right">Sold</th>
                  <th className="px-4 py-3 text-center">Status</th>
                  <th className="px-4 py-3 text-center">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-50">
                {filtered.map(p => (
                  <tr key={p.id} className="hover:bg-gray-50">
                    <td className="px-4 py-3">
                      <div className="flex items-center gap-3">
                        {p.image ? (
                          <img src={p.image} alt={p.name} className="w-10 h-10 object-cover rounded-lg shrink-0" />
                        ) : (
                          <div className="w-10 h-10 bg-gray-100 rounded-lg shrink-0 flex items-center justify-center">
                            <span className="material-symbols-outlined text-gray-300 text-base">image</span>
                          </div>
                        )}
                        <div>
                          <span className="font-medium line-clamp-1">{p.name}</span>
                          {(p as any).video_url && (
                            <span className="text-xs text-primary flex items-center gap-0.5">
                              <span className="material-symbols-outlined text-xs">play_circle</span> Video
                            </span>
                          )}
                        </div>
                      </div>
                    </td>
                    <td className="px-4 py-3 text-gray-500">{p.subcategory || p.category}</td>
                    <td className="px-4 py-3 text-right font-medium">₹{p.price.toLocaleString()}</td>
                    <td className="px-4 py-3 text-right">{p.stock}</td>
                    <td className="px-4 py-3 text-right">{p.sold}</td>
                    <td className="px-4 py-3 text-center">
                      <span className={`text-xs px-2 py-0.5 rounded-full ${p.active ? 'bg-emerald-50 text-emerald-700' : 'bg-gray-100 text-gray-500'}`}>
                        {p.active ? 'Active' : 'Inactive'}
                      </span>
                    </td>
                    <td className="px-4 py-3 text-center">
                      <div className="flex items-center justify-center gap-1">
                        <button onClick={() => openEdit(p)} className="p-1.5 hover:bg-gray-100 rounded-lg">
                          <span className="material-symbols-outlined text-base text-gray-500">edit</span>
                        </button>
                        <button onClick={() => deactivate(p.id)} className="p-1.5 hover:bg-red-50 rounded-lg">
                          <span className="material-symbols-outlined text-base text-red-400">delete</span>
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* ── Modal ── */}
      {modal.open && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
          <div className="bg-white rounded-3xl w-full max-w-lg max-h-[92vh] overflow-y-auto p-6">
            <div className="flex items-center justify-between mb-5">
              <h2 className="font-semibold text-lg">{modal.editing ? 'Edit Product' : 'Add Product'}</h2>
              <button onClick={() => setModal({ open: false, editing: null })}>
                <span className="material-symbols-outlined">close</span>
              </button>
            </div>

            <div className="space-y-4">
              {/* Name */}
              <input value={form.name || ''} onChange={e => setForm(p => ({ ...p, name: e.target.value }))}
                placeholder="Product Name *"
                className="w-full px-3 py-2.5 border border-gray-200 rounded-xl text-sm outline-none focus:border-primary" />

              {/* Category / Subcategory */}
              <div className="grid grid-cols-2 gap-3">
                <select value={form.category} onChange={e => setForm(p => ({ ...p, category: e.target.value }))}
                  className="px-3 py-2.5 border border-gray-200 rounded-xl text-sm outline-none focus:border-primary bg-white">
                  {CATS.map(c => <option key={c}>{c}</option>)}
                </select>
                <input value={form.subcategory || ''} onChange={e => setForm(p => ({ ...p, subcategory: e.target.value }))}
                  placeholder="Subcategory"
                  className="px-3 py-2.5 border border-gray-200 rounded-xl text-sm outline-none focus:border-primary" />
              </div>

              {/* Price / MRP / Stock */}
              <div className="grid grid-cols-3 gap-3">
                <input type="number" value={form.price || ''} onChange={e => setForm(p => ({ ...p, price: +e.target.value }))}
                  placeholder="Price *"
                  className="px-3 py-2.5 border border-gray-200 rounded-xl text-sm outline-none focus:border-primary" />
                <input type="number" value={form.mrp || ''} onChange={e => setForm(p => ({ ...p, mrp: +e.target.value }))}
                  placeholder="MRP *"
                  className="px-3 py-2.5 border border-gray-200 rounded-xl text-sm outline-none focus:border-primary" />
                <input type="number" value={form.stock || ''} onChange={e => setForm(p => ({ ...p, stock: +e.target.value }))}
                  placeholder="Stock"
                  className="px-3 py-2.5 border border-gray-200 rounded-xl text-sm outline-none focus:border-primary" />
              </div>

              {/* Brand */}
              <input value={form.brand || ''} onChange={e => setForm(p => ({ ...p, brand: e.target.value }))}
                placeholder="Brand"
                className="w-full px-3 py-2.5 border border-gray-200 rounded-xl text-sm outline-none focus:border-primary" />

              {/* Description */}
              <textarea value={form.description || ''} onChange={e => setForm(p => ({ ...p, description: e.target.value }))}
                placeholder="Description" rows={2}
                className="w-full px-3 py-2.5 border border-gray-200 rounded-xl text-sm outline-none focus:border-primary resize-none" />

              {/* Images */}
              <div>
                <p className="text-xs font-semibold text-gray-500 mb-1.5">Product Images *</p>
                <ImageUploadZone
                  images={form.images || []}
                  onAdd={url => setForm(p => ({ ...p, images: [...(p.images || []), url] }))}
                  onRemove={i => setForm(p => ({ ...p, images: (p.images || []).filter((_, j) => j !== i) }))}
                  uploading={imgUploading}
                  setUploading={setImgUploading}
                />
              </div>

              {/* Video */}
              <VideoUploadZone
                videoUrl={form.video_url || ''}
                onSet={url => setForm(p => ({ ...p, video_url: url }))}
                uploading={vidUploading}
                setUploading={setVidUploading}
              />

              {/* Sizes */}
              <div>
                <p className="text-xs font-semibold text-gray-500 mb-1.5">Sizes</p>
                <div className="flex gap-2 mb-2">
                  <input value={sizeInput} onChange={e => setSizeInput(e.target.value.toUpperCase())}
                    onKeyDown={e => { if (e.key === 'Enter' && sizeInput.trim()) { setForm(p => ({ ...p, sizes: [...(p.sizes || []), sizeInput.trim()] })); setSizeInput(''); } }}
                    placeholder="XS, S, M, L, XL…"
                    className="flex-1 px-3 py-2 border border-gray-200 rounded-xl text-sm outline-none focus:border-primary" />
                  <button type="button" onClick={() => { if (sizeInput.trim()) { setForm(p => ({ ...p, sizes: [...(p.sizes || []), sizeInput.trim()] })); setSizeInput(''); } }}
                    className="bg-gray-100 hover:bg-gray-200 px-3 rounded-xl text-sm">Add</button>
                </div>
                <div className="flex flex-wrap gap-2">
                  {(form.sizes || []).map((size, i) => (
                    <span key={i} className="flex items-center gap-1 bg-gray-100 rounded-lg px-2.5 py-1 text-sm">
                      {size}
                      <button type="button" onClick={() => setForm(p => ({ ...p, sizes: (p.sizes || []).filter((_, j) => j !== i) }))}
                        className="text-gray-400 hover:text-red-400 text-xs ml-1">✕</button>
                    </span>
                  ))}
                </div>
              </div>

              {/* Toggles */}
              <div className="flex gap-4 pt-1">
                {[
                  { key: 'featured', label: 'Featured' },
                  { key: 'is_new', label: 'New Arrival' },
                  { key: 'active', label: 'Active' },
                ].map(t => (
                  <label key={t.key} className="flex items-center gap-2 cursor-pointer">
                    <input type="checkbox" checked={!!(form as any)[t.key]}
                      onChange={e => setForm(p => ({ ...p, [t.key]: e.target.checked }))}
                      className="accent-primary w-4 h-4" />
                    <span className="text-sm">{t.label}</span>
                  </label>
                ))}
              </div>
            </div>

            <div className="flex gap-3 mt-5">
              <button type="button" onClick={() => setModal({ open: false, editing: null })}
                className="flex-1 py-2.5 border border-gray-200 rounded-xl text-sm">Cancel</button>
              <button type="button" onClick={save} disabled={saving || imgUploading || vidUploading}
                className="flex-1 py-2.5 bg-primary text-white rounded-xl text-sm font-semibold disabled:opacity-60">
                {saving ? 'Saving…' : imgUploading || vidUploading ? 'Uploading…' : modal.editing ? 'Update' : 'Create'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
