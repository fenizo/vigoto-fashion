import { useState, useEffect, useRef } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { productsApi, cartApi } from '../api/client';
import type { Product } from '../types';
import { useApp } from '../context/AppContext';
import ImageSkeleton from '../components/ImageSkeleton';
import ProductCard from '../components/ProductCard';
import axios from 'axios';

// ── Types ─────────────────────────────────────────────────────────────────────
interface Review {
  id: number;
  rating: number;
  title: string | null;
  body: string | null;
  user_name: string | null;
  user_id: number | null;
  created_at: string;
  images: string[];
}
interface ReviewStats {
  total: number; avg_rating: number;
  r1: number; r2: number; r3: number; r4: number; r5: number;
}

// ── Madurai pincode check ─────────────────────────────────────────────────────
// Madurai district pincodes start with 625
const isMaduraiPin = (pin: string) => /^625\d{3}$/.test(pin.trim());

// ── Helpers ───────────────────────────────────────────────────────────────────
function Stars({ value }: { value: number }) {
  return (
    <span className="inline-flex">
      {[1,2,3,4,5].map(i => (
        <span key={i} className={`text-sm ${i <= Math.round(value) ? 'text-yellow-400' : 'text-gray-200'}`}>★</span>
      ))}
    </span>
  );
}

function StarPicker({ value, onChange }: { value: number; onChange: (v: number) => void }) {
  const [hover, setHover] = useState(0);
  return (
    <div className="flex gap-1">
      {[1,2,3,4,5].map(i => (
        <button key={i} type="button"
          onMouseEnter={() => setHover(i)} onMouseLeave={() => setHover(0)} onClick={() => onChange(i)}
          className={`text-3xl transition-colors ${i <= (hover || value) ? 'text-yellow-400' : 'text-gray-200'}`}>★</button>
      ))}
    </div>
  );
}

function RatingBar({ label, count, total }: { label: string; count: number; total: number }) {
  const pct = total > 0 ? Math.round((count / total) * 100) : 0;
  return (
    <div className="flex items-center gap-2 text-xs" style={{ color: '#5a6060' }}>
      <span className="w-3 text-right">{label}</span>
      <span className="text-yellow-400">★</span>
      <div className="flex-1 h-1.5 bg-gray-100 rounded-full overflow-hidden">
        <div className="h-full bg-yellow-400 rounded-full" style={{ width: `${pct}%` }} />
      </div>
      <span className="w-5 text-right">{count}</span>
    </div>
  );
}

// ── Delivery Details Widget ───────────────────────────────────────────────────
function DeliveryDetails({ price }: { price: number }) {
  const [pincode,  setPincode]  = useState('');
  const [checked,  setChecked]  = useState(false);
  const [madurai,  setMadurai]  = useState(false);
  const [pinError, setPinError] = useState('');

  const checkPin = () => {
    const p = pincode.trim();
    if (!/^\d{6}$/.test(p)) { setPinError('Enter a valid 6-digit pincode'); return; }
    setPinError('');
    setMadurai(isMaduraiPin(p));
    setChecked(true);
  };

  const freeDelivery = price >= 999;

  return (
    <div className="border border-gray-100 rounded-2xl overflow-hidden bg-white shadow-sm">
      <div className="px-4 py-3 border-b border-gray-100">
        <p className="text-sm font-semibold" style={{ color: '#2d3433' }}>Delivery Details</p>
      </div>

      {/* Pincode check */}
      <div className="px-4 py-3 border-b border-gray-100 flex items-start gap-2">
        <span className="material-symbols-outlined text-base mt-0.5" style={{ color: '#757c7b' }}>location_on</span>
        <div className="flex-1">
          {!checked ? (
            <>
              <p className="text-xs mb-1.5" style={{ color: '#5a6060' }}>Enter pincode to check delivery</p>
              <div className="flex gap-2">
                <input
                  value={pincode}
                  onChange={e => { setPincode(e.target.value.replace(/\D/,'').slice(0,6)); setChecked(false); }}
                  placeholder="Enter pincode"
                  className="flex-1 border border-gray-200 rounded-xl px-3 py-1.5 text-sm outline-none focus:border-primary"
                  maxLength={6}
                  onKeyDown={e => e.key === 'Enter' && checkPin()}
                />
                <button onClick={checkPin}
                  className="px-3 py-1.5 bg-primary text-white text-xs font-bold rounded-xl hover:bg-primary-600 transition-colors">
                  Check
                </button>
              </div>
              {pinError && <p className="text-red-500 text-xs mt-1">{pinError}</p>}
            </>
          ) : (
            <div className="flex items-start justify-between gap-2">
              <div>
                <p className="text-xs font-semibold" style={{ color: '#2d3433' }}>
                  Delivering to {pincode}
                </p>
                {madurai ? (
                  <p className="text-xs text-emerald-600 font-semibold mt-0.5">
                    🚀 Same Day / Within 24 hrs delivery
                  </p>
                ) : (
                  <p className="text-xs font-medium mt-0.5" style={{ color: '#5a6060' }}>
                    Delivered in 3–5 business days
                  </p>
                )}
              </div>
              <button onClick={() => { setChecked(false); setPincode(''); }}
                className="text-primary text-xs font-semibold underline underline-offset-2 shrink-0">
                Change
              </button>
            </div>
          )}
        </div>
      </div>

      {/* Delivery charge */}
      <div className="px-4 py-3 border-b border-gray-100 flex items-center gap-2">
        <span className="material-symbols-outlined text-base" style={{ color: '#757c7b' }}>local_shipping</span>
        <div>
          {freeDelivery ? (
            <p className="text-xs font-semibold text-emerald-600">Free Delivery</p>
          ) : (
            <>
              <p className="text-xs font-semibold" style={{ color: '#2d3433' }}>₹49 Delivery charge</p>
              <p className="text-[10px]" style={{ color: '#9ca3af' }}>Free delivery on orders above ₹999</p>
            </>
          )}
        </div>
      </div>

      {/* COD */}
      <div className="px-4 py-3 flex items-center gap-2">
        <span className="material-symbols-outlined text-base" style={{ color: '#757c7b' }}>payments</span>
        <p className="text-xs font-semibold" style={{ color: '#2d3433' }}>Cash on Delivery available</p>
      </div>

      {/* Feature badges */}
      <div className="px-4 pb-4 flex gap-4 border-t border-gray-100 pt-3">
        {[
          { icon: 'replay', label: '7-day Returns' },
          { icon: 'currency_rupee', label: 'Cash on Delivery' },
          { icon: 'verified', label: 'Vigoto Assured' },
        ].map(b => (
          <div key={b.label} className="flex-1 flex flex-col items-center gap-1 text-center">
            <div className="w-9 h-9 rounded-full bg-primary/10 flex items-center justify-center">
              <span className="material-symbols-outlined text-base text-primary">{b.icon}</span>
            </div>
            <span className="text-[10px] leading-tight font-medium" style={{ color: '#5a6060' }}>{b.label}</span>
          </div>
        ))}
      </div>
    </div>
  );
}

// ── Write Review Modal ────────────────────────────────────────────────────────
function ReviewModal({ productId, token, onClose, onSubmit }: {
  productId: number; token: string;
  onClose: () => void; onSubmit: (review: Review) => void;
}) {
  const [rating,   setRating]  = useState(0);
  const [title,    setTitle]   = useState('');
  const [body,     setBody]    = useState('');
  const [images,   setImages]  = useState<File[]>([]);
  const [previews, setPreviews]= useState<string[]>([]);
  const [loading,  setLoading] = useState(false);
  const [error,    setError]   = useState('');
  const fileRef = useRef<HTMLInputElement>(null);

  const addImages = (files: FileList | null) => {
    if (!files) return;
    const arr = Array.from(files).slice(0, 5 - images.length);
    setImages(prev => [...prev, ...arr]);
    arr.forEach(f => {
      const reader = new FileReader();
      reader.onload = e => setPreviews(prev => [...prev, e.target?.result as string]);
      reader.readAsDataURL(f);
    });
  };

  const removeImage = (i: number) => {
    setImages(prev => prev.filter((_, idx) => idx !== i));
    setPreviews(prev => prev.filter((_, idx) => idx !== i));
  };

  const submit = async () => {
    if (!rating) { setError('Please select a rating'); return; }
    setError(''); setLoading(true);
    try {
      const fd = new FormData();
      fd.append('product_id', String(productId));
      fd.append('rating', String(rating));
      if (title) fd.append('title', title);
      if (body)  fd.append('body',  body);
      images.forEach(img => fd.append('images', img));
      const res = await axios.post('/api/reviews', fd, {
        headers: { Authorization: `Bearer ${token}` },
      });
      if (res.data.ok) { onSubmit(res.data.data); onClose(); }
      else setError(res.data.message || 'Failed to submit');
    } catch (e: any) {
      setError(e.response?.data?.message || 'Failed to submit review');
    }
    setLoading(false);
  };

  return (
    <div className="fixed inset-0 z-[300] flex items-end sm:items-center justify-center bg-black/50 backdrop-blur-sm p-4"
      onClick={e => e.target === e.currentTarget && onClose()}>
      <div className="bg-white rounded-3xl w-full max-w-md max-h-[90vh] overflow-y-auto shadow-2xl">
        <div className="flex items-center justify-between p-5 border-b border-gray-100">
          <h2 className="font-serif text-lg font-semibold" style={{ color: '#2d3433' }}>Write a Review</h2>
          <button onClick={onClose} className="material-symbols-outlined text-gray-400">close</button>
        </div>
        <div className="p-5 space-y-4">
          <div>
            <p className="text-sm font-semibold mb-2" style={{ color: '#2d3433' }}>Your Rating *</p>
            <StarPicker value={rating} onChange={setRating} />
          </div>
          <div>
            <p className="text-sm font-semibold mb-1" style={{ color: '#2d3433' }}>Review Title</p>
            <input value={title} onChange={e => setTitle(e.target.value)} placeholder="Summarise your experience"
              className="w-full px-3 py-2 text-sm border border-gray-200 rounded-xl outline-none focus:border-primary" maxLength={100} />
          </div>
          <div>
            <p className="text-sm font-semibold mb-1" style={{ color: '#2d3433' }}>Your Review</p>
            <textarea value={body} onChange={e => setBody(e.target.value)} placeholder="Tell others what you think about this product…"
              rows={4} className="w-full px-3 py-2 text-sm border border-gray-200 rounded-xl outline-none focus:border-primary resize-none" maxLength={1000} />
          </div>
          <div>
            <p className="text-sm font-semibold mb-2" style={{ color: '#2d3433' }}>Add Photos (optional)</p>
            <div className="flex flex-wrap gap-2">
              {previews.map((src, i) => (
                <div key={i} className="relative w-20 h-20 rounded-xl overflow-hidden">
                  <img src={src} alt="" className="w-full h-full object-cover" />
                  <button type="button" onClick={() => removeImage(i)}
                    className="absolute top-0.5 right-0.5 w-5 h-5 bg-black/60 rounded-full flex items-center justify-center">
                    <span className="material-symbols-outlined text-white" style={{ fontSize: 12 }}>close</span>
                  </button>
                </div>
              ))}
              {images.length < 5 && (
                <button type="button" onClick={() => fileRef.current?.click()}
                  className="w-20 h-20 rounded-xl border-2 border-dashed border-gray-200 flex flex-col items-center justify-center gap-1 hover:border-primary transition-colors">
                  <span className="material-symbols-outlined text-gray-400 text-xl">add_photo_alternate</span>
                  <span className="text-[10px] text-gray-400">Add photo</span>
                </button>
              )}
              <input ref={fileRef} type="file" accept="image/*" multiple className="hidden" onChange={e => addImages(e.target.files)} />
            </div>
            <p className="text-[10px] mt-1" style={{ color: '#9ca3af' }}>Up to 5 photos, max 10 MB each</p>
          </div>
          {error && <p className="text-red-500 text-sm">{error}</p>}
          <button onClick={submit} disabled={loading || !rating}
            className="w-full py-3 bg-primary text-white rounded-2xl font-semibold text-sm disabled:opacity-50 hover:bg-primary-600 transition-colors">
            {loading ? 'Submitting…' : 'Submit Review'}
          </button>
        </div>
      </div>
    </div>
  );
}

// ── Review Card ───────────────────────────────────────────────────────────────
function ReviewCard({ review, canDelete, onDelete }: {
  review: Review; canDelete?: boolean; onDelete?: () => void;
}) {
  const [lightbox, setLightbox] = useState<string | null>(null);
  const date = new Date(review.created_at).toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric' });
  return (
    <div className="bg-white rounded-2xl p-4 shadow-sm">
      <div className="flex items-start justify-between gap-2 mb-2">
        <div className="flex items-center gap-2">
          <div className="w-8 h-8 rounded-full bg-primary/10 flex items-center justify-center shrink-0">
            <span className="text-sm font-bold text-primary">{(review.user_name || 'A').charAt(0).toUpperCase()}</span>
          </div>
          <div>
            <p className="text-sm font-semibold" style={{ color: '#2d3433' }}>{review.user_name || 'Anonymous'}</p>
            <p className="text-[10px]" style={{ color: '#9ca3af' }}>{date}</p>
          </div>
        </div>
        <div className="flex items-center gap-2">
          <div className="flex items-center gap-1 bg-emerald-50 px-2 py-0.5 rounded-lg">
            <span className="text-xs font-bold text-emerald-700">{review.rating}</span>
            <span className="text-yellow-400 text-xs">★</span>
          </div>
          {canDelete && onDelete && (
            <button onClick={onDelete} className="material-symbols-outlined text-gray-300 hover:text-red-400 text-base transition-colors">delete</button>
          )}
        </div>
      </div>
      {review.title && <p className="text-sm font-semibold mb-1" style={{ color: '#2d3433' }}>{review.title}</p>}
      {review.body  && <p className="text-sm leading-relaxed" style={{ color: '#5a6060' }}>{review.body}</p>}
      {review.images && review.images.length > 0 && (
        <div className="flex gap-2 flex-wrap mt-3">
          {review.images.map((img, i) => (
            <button key={i} onClick={() => setLightbox(img)} className="w-20 h-20 rounded-xl overflow-hidden border border-gray-100">
              <img src={img} alt="" className="w-full h-full object-cover hover:scale-105 transition-transform" />
            </button>
          ))}
        </div>
      )}
      {lightbox && (
        <div className="fixed inset-0 z-[400] bg-black/90 flex items-center justify-center p-4" onClick={() => setLightbox(null)}>
          <img src={lightbox} alt="" className="max-w-full max-h-full rounded-2xl object-contain" />
          <button className="absolute top-4 right-4 w-10 h-10 flex items-center justify-center" onClick={() => setLightbox(null)}>
            <span className="material-symbols-outlined text-white text-3xl">close</span>
          </button>
        </div>
      )}
    </div>
  );
}

// ── Main ──────────────────────────────────────────────────────────────────────
export default function ProductDetail() {
  const { id } = useParams<{ id: string }>();
  const navigate  = useNavigate();
  const { token, user, toggleWishlist, isWishlisted, showToast, refreshCart } = useApp();

  const [product,      setProduct]      = useState<Product | null>(null);
  const [similar,      setSimilar]      = useState<Product[]>([]);
  const [reviews,      setReviews]      = useState<Review[]>([]);
  const [stats,        setStats]        = useState<ReviewStats | null>(null);
  const [loading,      setLoading]      = useState(true);
  const [selectedImg,  setSelectedImg]  = useState(0);
  const [selectedSize, setSelectedSize] = useState('');
  const [adding,       setAdding]       = useState(false);
  const [showModal,    setShowModal]    = useState(false);
  const [showAll,      setShowAll]      = useState(false);

  const loadReviews = async (productId: number) => {
    try {
      const res = await axios.get(`/api/reviews/${productId}`);
      if (res.data.ok) {
        setReviews(res.data.data.reviews || []);
        setStats(res.data.data.stats || null);
      }
    } catch {}
  };

  useEffect(() => {
    const load = async () => {
      setLoading(true);
      try {
        const res = await productsApi.getById(Number(id));
        if (res.data.ok && res.data.data) {
          const p = res.data.data;
          setProduct(p); setSelectedImg(0); setSelectedSize('');
          const simRes = await productsApi.getAll({ cat: p.category });
          if (simRes.data.ok) setSimilar((simRes.data.data || []).filter((x: Product) => x.id !== Number(id)).slice(0, 8));
          await loadReviews(p.id);
        }
      } catch {}
      setLoading(false);
    };
    load();
  }, [id]);

  const addToCart = async () => {
    if (!token) { navigate('/login'); return; }
    if (!selectedSize && product?.sizes?.length) { showToast('Please select a size', 'error'); return; }
    setAdding(true);
    try {
      await cartApi.add(product!.id, selectedSize || 'Free Size');
      await refreshCart();
      showToast('Added to cart');
    } catch (e: any) {
      showToast(e.response?.data?.message || 'Failed to add to cart', 'error');
    }
    setAdding(false);
  };

  const buyNow = async () => { await addToCart(); navigate('/cart'); };

  // After review submitted — reload from API to get fresh data (avoids state bugs)
  const handleNewReview = async (review: Review) => {
    if (product) {
      await loadReviews(product.id);
      // Refresh product rating
      try {
        const res = await productsApi.getById(product.id);
        if (res.data.ok && res.data.data) setProduct(res.data.data);
      } catch {}
    }
    showToast('Review submitted! Thank you ✨');
  };

  const handleDeleteReview = async (reviewId: number) => {
    try {
      await axios.delete(`/api/reviews/${reviewId}`, { headers: { Authorization: `Bearer ${token}` } });
      setReviews(prev => prev.filter(r => r.id !== reviewId));
      showToast('Review deleted');
      if (product) await loadReviews(product.id);
    } catch { showToast('Failed to delete', 'error'); }
  };

  if (loading) {
    return (
      <div className="max-w-screen-xl mx-auto px-4 py-4">
        <div className="grid md:grid-cols-2 gap-6">
          <div className="aspect-square bg-gray-100 rounded-2xl animate-shimmer" />
          <div className="space-y-4 pt-2">
            {[...Array(4)].map((_, i) => <div key={i} className="h-6 bg-gray-100 rounded animate-shimmer" />)}
          </div>
        </div>
      </div>
    );
  }

  if (!product) return <div className="p-8 text-center" style={{ color: '#9ca3af' }}>Product not found</div>;

  const images     = product.images?.length ? product.images : (product.image ? [product.image] : []);
  const discPct    = Math.round(((product.mrp - product.price) / product.mrp) * 100);
  const wishlisted = isWishlisted(product.id);
  const visibleReviews = showAll ? reviews : reviews.slice(0, 3);

  return (
    <div style={{ background: '#f9f9f8' }} className="min-h-screen pb-4">
      <div className="max-w-screen-xl mx-auto px-4 py-4">

        {/* Back */}
        <button onClick={() => navigate(-1)} className="flex items-center gap-1 text-sm mb-4" style={{ color: '#5a6060' }}>
          <span className="material-symbols-outlined text-lg">arrow_back_ios</span> Back
        </button>

        <div className="grid md:grid-cols-2 gap-6 mb-6">
          {/* ── Images ── */}
          <div>
            <div className="relative aspect-square rounded-3xl overflow-hidden mb-2" style={{ background: '#f2f4f3' }}>
              <ImageSkeleton src={images[selectedImg] || '/placeholder.jpg'} alt={product.name}
                containerClassName="w-full h-full" className="w-full h-full object-cover" />
              {discPct >= 10 && (
                <div className="absolute top-3 left-3 bg-primary text-white text-xs font-bold px-2 py-1 rounded-full">
                  {discPct}% OFF
                </div>
              )}
              <button onClick={() => toggleWishlist(product.id)}
                className="absolute top-3 right-3 w-10 h-10 bg-white rounded-full flex items-center justify-center shadow-md">
                <span className={`material-symbols-outlined text-xl ${wishlisted ? 'text-primary' : 'text-gray-400'}`}
                  style={{ fontVariationSettings: wishlisted ? "'FILL' 1" : "'FILL' 0" }}>favorite</span>
              </button>
            </div>
            {images.length > 1 && (
              <div className="flex gap-2 overflow-x-auto scrollbar-hide">
                {images.map((img, i) => (
                  <button key={i} onClick={() => setSelectedImg(i)}
                    className={`shrink-0 w-16 h-16 rounded-xl overflow-hidden border-2 transition-colors ${i === selectedImg ? 'border-primary' : 'border-transparent'}`}>
                    <img src={img} alt="" className="w-full h-full object-cover" />
                  </button>
                ))}
              </div>
            )}
          </div>

          {/* ── Details ── */}
          <div className="py-1 space-y-4">
            <div>
              <p className="text-sm mb-1" style={{ color: '#9ca3af' }}>{product.brand} · {product.subcategory || product.category}</p>
              <h1 className="font-serif text-2xl font-semibold leading-snug" style={{ color: '#2d3433' }}>{product.name}</h1>
            </div>

            {/* Price */}
            <div className="flex items-baseline gap-3">
              <span className="text-3xl font-bold" style={{ color: '#2d3433' }}>₹{product.price.toLocaleString()}</span>
              {product.mrp > product.price && (
                <span className="text-lg line-through" style={{ color: '#9ca3af' }}>₹{product.mrp.toLocaleString()}</span>
              )}
              {discPct > 0 && <span className="text-sm font-bold text-emerald-600">{discPct}% off</span>}
            </div>

            {/* Rating pill */}
            {product.rating > 0 && (
              <div className="flex items-center gap-2">
                <div className="flex items-center gap-1 bg-emerald-50 px-2.5 py-1 rounded-lg">
                  <span className="text-sm font-bold text-emerald-700">{product.rating}</span>
                  <span className="text-yellow-400 text-sm">★</span>
                </div>
                <span className="text-sm" style={{ color: '#9ca3af' }}>{product.reviews} ratings</span>
              </div>
            )}

            {/* Sizes */}
            {product.sizes && product.sizes.length > 0 && (
              <div>
                <p className="text-sm font-semibold mb-2" style={{ color: '#2d3433' }}>Select Size</p>
                <div className="flex flex-wrap gap-2">
                  {product.sizes.map(size => (
                    <button key={size} onClick={() => setSelectedSize(size)}
                      className={`px-4 py-2 rounded-xl border text-sm font-medium transition-colors
                        ${selectedSize === size ? 'border-primary bg-primary/10 text-primary' : 'border-gray-200 text-gray-700 hover:border-gray-400'}`}>
                      {size}
                    </button>
                  ))}
                </div>
              </div>
            )}

            {/* Description */}
            {product.description && (
              <div>
                <p className="text-sm font-semibold mb-1" style={{ color: '#2d3433' }}>Description</p>
                <p className="text-sm leading-relaxed" style={{ color: '#5a6060' }}>{product.description}</p>
              </div>
            )}

            {/* Stock */}
            <p className={`text-sm font-medium ${product.stock > 0 ? 'text-emerald-600' : 'text-red-500'}`}>
              {product.stock > 10 ? '✓ In Stock' : product.stock > 0 ? `⚡ Only ${product.stock} left!` : '✗ Out of Stock'}
            </p>

            {/* Action buttons */}
            <div className="flex gap-3">
              <button onClick={addToCart} disabled={adding || product.stock === 0}
                className="flex-1 py-3 border-2 border-primary text-primary rounded-2xl font-semibold text-sm hover:bg-primary/5 disabled:opacity-50 transition-colors">
                {adding ? 'Adding…' : 'Add to Cart'}
              </button>
              <button onClick={buyNow} disabled={product.stock === 0}
                className="flex-1 py-3 bg-primary text-white rounded-2xl font-semibold text-sm hover:bg-primary-600 disabled:opacity-50 transition-colors">
                Buy Now
              </button>
            </div>

            {/* ── Delivery Details ── */}
            <DeliveryDetails price={product.price} />
          </div>
        </div>

        {/* ── Reviews ──────────────────────────────────────────────────────── */}
        <section className="mb-8">
          <div className="flex items-center justify-between mb-4">
            <h2 className="font-serif text-xl font-semibold" style={{ color: '#2d3433' }}>
              Reviews {stats && stats.total > 0 ? `(${stats.total})` : ''}
            </h2>
            {token && (
              <button onClick={() => setShowModal(true)}
                className="flex items-center gap-1.5 bg-primary text-white text-sm font-semibold px-4 py-2 rounded-xl hover:bg-primary-600 transition-colors">
                <span className="material-symbols-outlined text-base">rate_review</span>
                Write Review
              </button>
            )}
          </div>

          {/* Rating summary */}
          {stats && stats.total > 0 && (
            <div className="bg-white rounded-2xl p-4 mb-4 shadow-sm flex gap-6 items-center">
              <div className="text-center shrink-0">
                <p className="text-4xl font-bold" style={{ color: '#2d3433' }}>{Number(stats.avg_rating).toFixed(1)}</p>
                <Stars value={stats.avg_rating} />
                <p className="text-xs mt-1" style={{ color: '#9ca3af' }}>{stats.total} reviews</p>
              </div>
              <div className="flex-1 space-y-1">
                <RatingBar label="5" count={stats.r5 || 0} total={stats.total} />
                <RatingBar label="4" count={stats.r4 || 0} total={stats.total} />
                <RatingBar label="3" count={stats.r3 || 0} total={stats.total} />
                <RatingBar label="2" count={stats.r2 || 0} total={stats.total} />
                <RatingBar label="1" count={stats.r1 || 0} total={stats.total} />
              </div>
            </div>
          )}

          {/* Review list */}
          {reviews.length === 0 ? (
            <div className="bg-white rounded-2xl p-8 text-center shadow-sm">
              <span className="material-symbols-outlined text-4xl text-gray-200">rate_review</span>
              <p className="mt-2 text-sm" style={{ color: '#9ca3af' }}>No reviews yet. Be the first!</p>
              {token
                ? <button onClick={() => setShowModal(true)} className="mt-3 text-primary text-sm font-semibold underline underline-offset-2">Write a Review</button>
                : <button onClick={() => navigate('/login')} className="mt-3 text-primary text-sm font-semibold underline underline-offset-2">Login to review</button>}
            </div>
          ) : (
            <div className="space-y-3">
              {visibleReviews.map(rev => (
                <ReviewCard key={rev.id} review={rev}
                  canDelete={!!(user && (user.id === rev.user_id || user.role === 'admin'))}
                  onDelete={() => handleDeleteReview(rev.id)} />
              ))}
              {reviews.length > 3 && (
                <button onClick={() => setShowAll(p => !p)}
                  className="w-full py-3 border border-gray-200 rounded-2xl text-sm font-semibold bg-white hover:border-primary hover:text-primary transition-colors" style={{ color: '#5a6060' }}>
                  {showAll ? 'Show Less' : `See All ${reviews.length} Reviews`}
                </button>
              )}
            </div>
          )}

          {!token && reviews.length > 0 && (
            <p className="text-center text-sm mt-3" style={{ color: '#9ca3af' }}>
              <button onClick={() => navigate('/login')} className="text-primary font-semibold">Login</button> to write a review
            </p>
          )}
        </section>

        {/* Similar Products */}
        {similar.length > 0 && (
          <div className="mb-8">
            <h2 className="font-serif text-lg font-semibold mb-3" style={{ color: '#2d3433' }}>Similar Products</h2>
            <div className="flex gap-3 overflow-x-auto scrollbar-hide pb-2">
              {similar.map(p => (
                <div key={p.id} className="shrink-0 w-40"><ProductCard product={p} /></div>
              ))}
            </div>
          </div>
        )}
      </div>

      {showModal && token && (
        <ReviewModal productId={product.id} token={token} onClose={() => setShowModal(false)} onSubmit={handleNewReview} />
      )}
    </div>
  );
}
