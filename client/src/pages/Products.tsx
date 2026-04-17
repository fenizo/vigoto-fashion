import { useState, useEffect, useCallback } from 'react';
import { useSearchParams } from 'react-router-dom';
import { productsApi } from '../api/client';
import type { Product } from '../types';
import ProductCard from '../components/ProductCard';

const CATEGORIES = ['All', 'Western', 'Ethnic', 'Footwear', 'Beauty', 'Add-Ons'];
const SORT_OPTIONS = [
  { value: '', label: 'Relevance' },
  { value: 'price_asc', label: 'Price: Low to High' },
  { value: 'price_desc', label: 'Price: High to Low' },
  { value: 'rating', label: 'Top Rated' },
  { value: 'new', label: 'Newest First' },
];

export default function Products() {
  const [searchParams, setSearchParams] = useSearchParams();
  const [products, setProducts] = useState<Product[]>([]);
  const [filtered, setFiltered] = useState<Product[]>([]);
  const [loading, setLoading] = useState(true);
  const [drawerOpen, setDrawerOpen] = useState(false);

  const catParam = searchParams.get('cat') || '';
  const qParam = searchParams.get('q') || '';
  const sortParam = searchParams.get('sort') || '';

  const [priceMax, setPriceMax] = useState(10000);
  const [minDiscount, setMinDiscount] = useState(0);
  const [minRating, setMinRating] = useState(0);
  const [activeCat, setActiveCat] = useState(catParam || 'All');

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const params: Record<string, any> = {};
      if (catParam) params.cat = catParam;
      if (qParam) params.q = qParam;
      const res = await productsApi.getAll(params);
      if (res.data.ok) setProducts(res.data.data || []);
    } catch {}
    setLoading(false);
  }, [catParam, qParam]);

  useEffect(() => { load(); }, [load]);

  useEffect(() => {
    let list = [...products];
    if (activeCat && activeCat !== 'All') list = list.filter(p => p.category === activeCat);
    list = list.filter(p => p.price <= priceMax);
    if (minDiscount > 0) list = list.filter(p => ((p.mrp - p.price) / p.mrp) * 100 >= minDiscount);
    if (minRating > 0) list = list.filter(p => p.rating >= minRating);

    // Sort
    if (sortParam === 'price_asc') list.sort((a, b) => a.price - b.price);
    else if (sortParam === 'price_desc') list.sort((a, b) => b.price - a.price);
    else if (sortParam === 'rating') list.sort((a, b) => b.rating - a.rating);
    else if (sortParam === 'new') list.sort((a, b) => (b.is_new ? 1 : 0) - (a.is_new ? 1 : 0));

    setFiltered(list);
  }, [products, activeCat, priceMax, minDiscount, minRating, sortParam]);

  const setSort = (v: string) => {
    const p = new URLSearchParams(searchParams);
    if (v) p.set('sort', v); else p.delete('sort');
    setSearchParams(p);
  };

  return (
    <div className="max-w-screen-xl mx-auto px-4 py-4">
      {/* Header row */}
      <div className="flex items-center justify-between gap-3 mb-4">
        <h1 className="font-serif text-xl font-semibold">
          {qParam ? `"${qParam}"` : (catParam || 'All Products')}
        </h1>
        <div className="flex items-center gap-2">
          <select
            value={sortParam}
            onChange={e => setSort(e.target.value)}
            className="text-sm border border-gray-200 rounded-lg px-2 py-1.5 outline-none"
          >
            {SORT_OPTIONS.map(o => <option key={o.value} value={o.value}>{o.label}</option>)}
          </select>
          <button
            onClick={() => setDrawerOpen(true)}
            className="flex items-center gap-1 text-sm border border-gray-200 rounded-lg px-3 py-1.5"
          >
            <span className="material-symbols-outlined text-base">tune</span>
            Filters
          </button>
        </div>
      </div>

      {/* Category chips */}
      <div className="flex gap-2 overflow-x-auto scrollbar-hide pb-2 mb-4">
        {CATEGORIES.map(cat => (
          <button
            key={cat}
            onClick={() => {
              setActiveCat(cat);
              const p = new URLSearchParams(searchParams);
              if (cat === 'All') p.delete('cat'); else p.set('cat', cat);
              setSearchParams(p);
            }}
            className={`shrink-0 px-4 py-1.5 rounded-full text-sm font-medium border transition-colors
              ${activeCat === cat || (activeCat === 'All' && cat === 'All')
                ? 'bg-primary text-white border-primary'
                : 'bg-white text-gray-600 border-gray-200'}`}
          >
            {cat}
          </button>
        ))}
      </div>

      {/* Results count */}
      <p className="text-sm text-gray-400 mb-3">{filtered.length} products</p>

      {/* Grid */}
      {loading ? (
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-3">
          {[...Array(8)].map((_, i) => (
            <div key={i} className="bg-white rounded-2xl overflow-hidden">
              <div className="aspect-[3/4] animate-shimmer" />
              <div className="p-2.5 space-y-2">
                <div className="h-3 bg-gray-100 rounded" />
                <div className="h-4 bg-gray-100 rounded w-3/4" />
              </div>
            </div>
          ))}
        </div>
      ) : filtered.length === 0 ? (
        <div className="text-center py-20">
          <span className="material-symbols-outlined text-5xl text-gray-200">search_off</span>
          <p className="text-gray-400 mt-3">No products found</p>
        </div>
      ) : (
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-3">
          {filtered.map(p => <ProductCard key={p.id} product={p} />)}
        </div>
      )}

      {/* Filter Drawer */}
      {drawerOpen && (
        <div className="fixed inset-0 z-50 flex">
          <div className="flex-1 bg-black/40" onClick={() => setDrawerOpen(false)} />
          <div className="bg-white w-72 h-full overflow-y-auto p-5 shadow-xl">
            <div className="flex items-center justify-between mb-5">
              <h3 className="font-semibold text-lg">Filters</h3>
              <button onClick={() => setDrawerOpen(false)}>
                <span className="material-symbols-outlined">close</span>
              </button>
            </div>

            {/* Price */}
            <div className="mb-6">
              <p className="font-medium text-sm mb-2">Max Price: ₹{priceMax.toLocaleString()}</p>
              <input
                type="range" min={500} max={10000} step={500}
                value={priceMax}
                onChange={e => setPriceMax(+e.target.value)}
                className="w-full accent-primary"
              />
              <div className="flex justify-between text-xs text-gray-400 mt-1">
                <span>₹500</span><span>₹10,000</span>
              </div>
            </div>

            {/* Discount */}
            <div className="mb-6">
              <p className="font-medium text-sm mb-2">Min Discount</p>
              {[0, 10, 20, 30, 50].map(d => (
                <label key={d} className="flex items-center gap-2 py-1 cursor-pointer">
                  <input type="radio" name="discount" checked={minDiscount === d}
                    onChange={() => setMinDiscount(d)} className="accent-primary" />
                  <span className="text-sm">{d === 0 ? 'Any' : `${d}% or more`}</span>
                </label>
              ))}
            </div>

            {/* Rating */}
            <div className="mb-6">
              <p className="font-medium text-sm mb-2">Min Rating</p>
              {[0, 3, 4, 4.5].map(r => (
                <label key={r} className="flex items-center gap-2 py-1 cursor-pointer">
                  <input type="radio" name="rating" checked={minRating === r}
                    onChange={() => setMinRating(r)} className="accent-primary" />
                  <span className="text-sm flex items-center gap-1">
                    {r === 0 ? 'Any' : (
                      <>{r}+ <span className="material-symbols-outlined text-amber-400 text-base" style={{ fontVariationSettings: "'FILL' 1" }}>star</span></>
                    )}
                  </span>
                </label>
              ))}
            </div>

            <button
              onClick={() => { setPriceMax(10000); setMinDiscount(0); setMinRating(0); }}
              className="w-full border border-gray-200 rounded-xl py-2 text-sm text-gray-500"
            >
              Clear Filters
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
