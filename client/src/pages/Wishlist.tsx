import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { productsApi, cartApi } from '../api/client';
import type { Product } from '../types';
import { useApp } from '../context/AppContext';
import ImageSkeleton from '../components/ImageSkeleton';

export default function Wishlist() {
  const navigate = useNavigate();
  const { wishlistIds, toggleWishlist, token, showToast, refreshCart } = useApp();
  const [products, setProducts] = useState<Product[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!token) { setLoading(false); return; }
    const load = async () => {
      if (!wishlistIds.length) { setLoading(false); return; }
      try {
        // Load all then filter — simple approach for small lists
        const res = await productsApi.getAll();
        if (res.data.ok) {
          setProducts((res.data.data || []).filter(p => wishlistIds.includes(p.id)));
        }
      } catch {}
      setLoading(false);
    };
    load();
  }, [wishlistIds, token]);

  const addToCart = async (product: Product) => {
    if (!token) { navigate('/login'); return; }
    if (product.sizes && product.sizes.length > 0) {
      navigate(`/product/${product.id}`);
      showToast('Please select a size first', 'info');
      return;
    }
    try {
      await cartApi.add(product.id, 'Free Size');
      await refreshCart();
      showToast('Added to cart');
    } catch { showToast('Failed to add to cart', 'error'); }
  };

  if (!token) {
    return (
      <div className="max-w-screen-md mx-auto px-4 py-20 text-center">
        <span className="material-symbols-outlined text-6xl text-gray-200">favorite</span>
        <p className="text-gray-400 mt-3 mb-5">Login to see your wishlist</p>
        <button onClick={() => navigate('/login')} className="bg-primary text-white px-6 py-3 rounded-2xl font-semibold">
          Sign In
        </button>
      </div>
    );
  }

  return (
    <div className="max-w-screen-md mx-auto px-4 py-4">
      <div className="flex items-center justify-between mb-4">
        <h1 className="font-serif text-xl font-semibold">My Wishlist ({wishlistIds.length})</h1>
        {products.length > 0 && (
          <button onClick={async () => {
            for (const p of products) await addToCart(p);
          }} className="text-primary text-sm font-medium">
            Add All to Cart
          </button>
        )}
      </div>

      {loading ? (
        <div className="grid grid-cols-2 gap-3">
          {[1, 2, 3, 4].map(i => (
            <div key={i} className="bg-white rounded-2xl overflow-hidden">
              <div className="aspect-[3/4] animate-shimmer" />
              <div className="p-3 space-y-2">
                <div className="h-3 bg-gray-100 rounded" />
                <div className="h-4 bg-gray-100 rounded w-2/3" />
              </div>
            </div>
          ))}
        </div>
      ) : !products.length ? (
        <div className="text-center py-20">
          <span className="material-symbols-outlined text-6xl text-gray-200">favorite</span>
          <p className="text-gray-400 mt-3 mb-5">Your wishlist is empty</p>
          <button onClick={() => navigate('/products')} className="bg-primary text-white px-6 py-3 rounded-2xl font-semibold">
            Explore Products
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-2 gap-3">
          {products.map(product => (
            <div key={product.id} className="bg-white rounded-2xl overflow-hidden">
              <div className="relative aspect-[3/4] cursor-pointer" onClick={() => navigate(`/product/${product.id}`)}>
                <ImageSkeleton src={product.image || product.images?.[0] || '/placeholder.jpg'}
                  alt={product.name}
                  containerClassName="w-full h-full"
                  className="w-full h-full object-cover" />
                <button onClick={e => { e.stopPropagation(); toggleWishlist(product.id); }}
                  className="absolute top-2 right-2 w-8 h-8 bg-white/90 rounded-full flex items-center justify-center">
                  <span className="material-symbols-outlined text-primary text-lg" style={{ fontVariationSettings: "'FILL' 1" }}>favorite</span>
                </button>
              </div>
              <div className="p-2.5">
                <p className="text-sm font-medium line-clamp-1 mb-1">{product.name}</p>
                <div className="flex items-center justify-between">
                  <div>
                    <span className="font-bold text-sm">₹{product.price.toLocaleString()}</span>
                    <span className="text-xs text-gray-400 line-through ml-1">₹{product.mrp.toLocaleString()}</span>
                  </div>
                  <button onClick={() => addToCart(product)}
                    className="bg-primary/10 text-primary text-xs font-semibold px-2.5 py-1.5 rounded-lg">
                    Add
                  </button>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
