import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { productsApi } from '../api/client';
import type { Product } from '../types';
import ProductCard from '../components/ProductCard';

// ── Fallback data matching original HTML exactly ─────────────────────────────
const FALLBACK_CATS = [
  { name: 'Western',  image: 'https://lh3.googleusercontent.com/aida-public/AB6AXuAo9CfCLCiS49djJ2r01K-mN4yXHazubmYFNR2rk-jv-2vIRabjegrPa1nVagop8zqznf2zT9WeEw4ebEjl8aNOc3d4nJKxfjkPFHfpglq3TehkKrOmYgMc_cSh107IWKvslvCd4yieb0oCJzmA6rUujHThUVrlDTEvF5ul1PdfDCUkxIQXmXHUZb3QQ5cXndLttNpyiNaeRF3Ua8wzWKSVUxeT3_geVT61SNYesA1h5YPcbEyju7aFK9ZNR5jmk2VGH3S0EqFxokg', icon: '👗', color: 'from-rose-100 to-pink-50' },
  { name: 'Ethnic',   image: 'https://lh3.googleusercontent.com/aida-public/AB6AXuDnuJh5sT2ddb6auzwLlPNs4QEYxS6CSAenC5_8QPHkHnsyWtNbHMd9-ucOPUy9I1tslW0Xac_48z1t6eNYL3x7b5rLoIgqVuTIE8EzvN_kuw52ks5L8fUiiSSWOvYMyilWNk15KOKaItYst-UW_SYWi9GlILyDYLv3blaMro_xRVe-2Y_AZ2GWYKfZlvcSRIfSZ9xBpzDJiw1rG3L1Foi_Vm3QF5LKM3yDPdVznrn115xkBojAbII6OoN8dkfS_oY2SrcW307RXgc', icon: '🥻', color: 'from-amber-100 to-yellow-50' },
  { name: 'Footwear', image: 'https://lh3.googleusercontent.com/aida-public/AB6AXuBTAwFFWe6KIn3ZW7ryPZlSRnDxNZN-FqoMnQxyE3tOBX0lInUfCpOig1aeuOZ20v4z9cNyyx57gMygdguqmUXr4dRtt1oJnqsZs3WzYQH37S2nk8uy2GfeQVBVapkE_abIvp92j-tiQ13bEpHQ5aGflGRJcJbKX48J9CK4PV090YUKJQSewPTAJxzECciUj9uk0Xdlv9mgHgWH6f01oITzqrLpYetCHMwJhnvs3vf7Pwf-9vk7kQ1BI0bC-BOnXMMlvJA', icon: '👡', color: 'from-purple-100 to-violet-50' },
  { name: 'Beauty',   image: 'https://lh3.googleusercontent.com/aida-public/AB6AXuDLTlOFY4l7N29zi716FtXrJrE_fAVW3AFlDxpvSJ3Dxr4JXcSRPNxsyxVaLhZtm5JkTqWFpcDAwTSBpTyNfnGpZMBioRJ7ZFP_CumwAXQqy7iDBTzM7cOXIezrQs8EDLQa4vQLtLwdFUDjjeAuoWYM3I-34iu5bgHs0inj6VCSGrBqNhdVm-fSXRLCb57NOBrfaQlK7rkVj8mIHTjZPHflKhnwzcTHEACeC84QEOLYIhsixFUoxKoln_981byxNzsVEzuuWS0KO0Y', icon: '💄', color: 'from-red-100 to-rose-50' },
  { name: 'Add-Ons',  image: 'https://lh3.googleusercontent.com/aida-public/AB6AXuAABR42AhKOxoLVxyYHSkUGJ6Jb5l958vUnV-As4a5RFU1CIFJJ4InTW9_T4TDGlzWt7BDSKH-xUVccn5f1uMi392SmGbdaCFBYWISw_Iiqo5iar6pIQLTnyIP0OUkUoPRH2p6DkAZ44aFgRtRkBqAIg9R0S2B60WrE8wwu_PWJefB4sGJK2ypWvIpwrlDU3Zze6l4p8o5U8ezj5BmxpeM_DGRUX0Ay3YkwFg7GHdQ0_5a7_UMkLvMdH7IAbTgZuhgOjrRzNlGLAhQ', icon: '👜', color: 'from-teal-100 to-cyan-50' },
];

const FALLBACK_SLIDES = [
  { title: 'Up To 70% Off', subtitle: 'Spring Sale', body: 'Unlock Exciting Freebies', cta_text: 'Shop Now', cta_url: '/products', bg_color: 'from-rose-50 to-pink-100', image_url: 'https://lh3.googleusercontent.com/aida-public/AB6AXuCnTtlogMQHiPtzcToA-qU2_oi-tfzcqx5Q330XAG3Zw1K5rlykOqTHf2NZOu7KX8dFz2cvSg4HM4lEjqQjPiOJ033mza2yNGY2yzlWFt6JRUSqanA1T5d7qTEEM7zn2bGGE8IzpJUe1XGf-Z0Hht0XBeqLCXC1uhQhKdRjQFA-qkMhvlTmKKy2e0aAH2m1QoqtoYWO1V4Qvg24g3b_Mtuoz5wh2DK5__gzpqY7vsyCuCu7rFiicYUZUHQdubz8KRLAwagmKPckwn4' },
  { title: 'New Season', subtitle: 'Ethnic Arrivals', body: 'Fresh styles just landed', cta_text: 'Shop Ethnic', cta_url: '/products?cat=Ethnic', bg_color: 'from-amber-50 to-rose-100', image_url: 'https://images.unsplash.com/photo-1583391733956-3750e0ff4e8b?w=600&auto=format&fit=crop' },
  { title: 'Step in Style', subtitle: 'Footwear Edit', body: 'Walk the trend', cta_text: 'Shop Shoes', cta_url: '/products?cat=Footwear', bg_color: 'from-violet-50 to-indigo-100', image_url: 'https://images.unsplash.com/photo-1543163521-1bf539c55dd2?w=600&auto=format&fit=crop' },
];

const COUPONS = [
  { label: 'Extra', value: '15%', unit: 'OFF', desc: 'On your first order',      code: 'NFNEW15',  bg: 'bg-[#d67a73]' },
  { label: 'Flat',  value: '₹300', unit: 'OFF', desc: 'On orders above ₹1999',  code: 'SAVE300',  bg: 'bg-[#5f5f5b]' },
  { label: 'Extra', value: '10%', unit: 'OFF', desc: 'On orders above ₹999',    code: 'VIGOTO10', bg: 'bg-[#d67a73]' },
];

const SUB_CATS = [
  { label: 'Jeans',           q: 'sub=Jeans',    img: 'https://lh3.googleusercontent.com/aida-public/AB6AXuCUbKQ9xVMlnbN4y_BVSyZvv9QOfcNAUhioDfqXYVDT8viCgpg_9zdOvEAjoYbei5oEfLiyR3RyC9Bpa2wG1S1O6h-V5WiAhtBbMfpC1B_51HQoTT8uU_WioGGuznSO3tNEegjeRnmsl0tw51lrO7-IWBZAXNLTkkr4it1wu_wQPjMhJNWqu9R4DfnGXaFjAydLx7hfSzFNWWhMc9lDgl8lbnoFouseR7xvoI7YNyCZ3iV3RmAeRzcACSzJbiR9qkotGNcXrxvEu8E' },
  { label: 'Ethnic Dresses',  q: 'sub=Suits',    img: 'https://lh3.googleusercontent.com/aida-public/AB6AXuBWhLNSx5WVQ2n4KvffNFM6iP-B2FTzH-j-JAuUiwJghWT3KLEQEYq9CuBAJb84WJKdiRLj-z590GQs-VlHrzlG-2z4Aw-kSZPhMFfhjevDv46f6j8q4nuwLZaqJT3kSfiBQpGtw6SnriYPXOibfUNmebyKTMHasx5aUkamvPufQUtz1PA4-rqoe9L7S-UUanFPqzNxAPR12vBu36i-GC2686D5n9ss4GCIbxI0E4w6ZMFn9fF38oElUQyRdHzamzkKVsK0D1rAGFs' },
  { label: 'T-Shirts',        q: 'sub=T-Shirts', img: 'https://lh3.googleusercontent.com/aida-public/AB6AXuDjv0B1olb0CoJNH27LQQ0ZZw_lvu8LOhORKkBTW8Bv_Wbtv26-rizRnq2an6rj1ApIlfyisI9JSeRwVNJY3TKUUsnfOOIoCZdXVfcvFppFUDFf43h2QLrF6Y0q7QpZFDnFjwIDRGc9CO08i5fE3WqGU6P9sNTfNmcn9jJc4M2J6rRg10d7rbg_L1krtTJFShPljntYd3BRT500ZFjL611huHYpKlJXvvm4Dc0xBN5yVQCsBAx8M4Gz8BR80BFqYOxV23NaU1ZLKG0' },
  { label: 'Curve Collection',q: 'cat=Western',  img: 'https://lh3.googleusercontent.com/aida-public/AB6AXuB0r-s2bYteqKwByuoxbpImzBrgZjjJJ_ercqt8gKrebUjLlpOkB0ckt28G9-HoD1sshqnpq_h60-YB3dLG3nK70WfzSEaEouT3z5A1BG2oozIwI7cADS4TiGDvf2kNF-oSs-dzeby53ntDCagENhwNg1Zao1IWN-CrILfHjd1_J3Pqsxx6Je59E10KnESrB5ZmOfsSJM1tTl2Iz8vB55DS8WXaFUR2rokN1C56VZ-FcTIf5HfqP-U43QQ7a9arSZt6tlnqoX-C9D8o' },
  { label: 'Flip-Flops',      q: 'sub=Flip-Flops', img: 'https://lh3.googleusercontent.com/aida-public/AB6AXuDv991rkLKJZUnYGtdVNUPB_lXN7dKKuHnoKregX91YCiZ-_S6Ya_8m4fdpfC93WwyDu8hgpkcrzPnbe1eFUBmyEvdf4LUnx49G5MRG1sWhZdra1jANBQRTRAFNd70YzpJC36Sv7zhMvufrTNdkCCsR-GQaLxVXrhAAR4Dklr5Xax2uY4mrq_4p65sIMskA30457aTFTl8XMXr2Voig2UBVvCF-HTGy9ZlgvaUolTUihhTAZj5mxz5lWAojo1lqShJe3gUikjsPG2Q' },
  { label: 'Flats & Heels',   q: 'sub=Flats',    img: 'https://lh3.googleusercontent.com/aida-public/AB6AXuBD7aBVc94fwhW3vYCto81C_hiNfee6qwDwGX8w4ugBPGlLvXYBjacUPHt7XW_jd_Us3xsywi3f96zh8MVley2EbkSYzlyfGlcEFAa8fOacnmkhB0XQoNbOepuUgc0X-348YQG7qGfhN_TxQdeqWMhXBfiqw3UCjlSgcv2rX_je8FRkoK-QADI4EhTCkHvelgQcpQ6pVIRUy8HtEpJAHOFVzImKAXgFV9nocp9hSUK0S46OwCL8lCVsyR33EFMHUjIXcPrjKVvV4zw' },
  { label: 'Casual Shoes',    q: 'sub=Casual',   img: 'https://lh3.googleusercontent.com/aida-public/AB6AXuCNVjlTzwzetlMIC5xHdqBDSsgox7YAvyu-AhdI9D7s60x349Z2MYvRiupKZeJa7i2vFnOri7o5I2MxsF6pq6uPepJYNTPfhqdB0kPJOcxDKgtCq0f7tCdLZFVoz1gB03tIba4WmqIGvECWJtGMSinC2Aw9cp00Z2RzVQILqHEkFsSLfxUcwJuy_3uBF7JlobD-Bn_n0uIbpDLTX8nXOsHWWtXlLbv7QS0X2K0Rcrd4nvmGqDI-QUAVv7ff-n02ys1UAi6ZH9qC8lc' },
  { label: 'Sports Shoes',    q: 'sub=Sports',   img: 'https://lh3.googleusercontent.com/aida-public/AB6AXuBl-tzkIuRj7vqoMcu9EdAOGw3--yBswRh8MbjyeM0uHMWChWzkA4krq6Oa1-vhmXFC56-5YS4k_4VenC3nbhpxaAUA1cL_vfi_gCmJbI0sSsaykFcOwnabKOz3joCXZTV69m4BgANS3GIp8DuYWP1991X_-HpIHbnNzXUA7MpsugKzU_TMiD0zXjE1zhtcjPMcFUREYc4uyDr7Qd7G1kr7swBH-APS4qO3cQKVtzXOHXVE02TCEuxFTGzmG4Ohyl8ms' },
  { label: 'Lingerie',        q: 'cat=Beauty',   img: 'https://lh3.googleusercontent.com/aida-public/AB6AXuB7oobJIk59Qpo1cModW87JSXNKlpgMem3BvsevjJlZeHgMbzESQXGl7NBqdZrX2qpUhLbqY3_kMnN7TNp9GS6HCgtyepaWV6sjOEdi0DKMEsl1PLe6PvlJfRjP33L3ebSkwiUF5ZFY6GBLCJQYPcA5aEgx8mCIQpm8WsWr1mGpJ5rc8YbLCJG5SEaUFZx5VpYW-3tKc4-CocIKMRYGl8vYeNi-kMjqkCvcqb_Gj0yMXgg07vSf-kFmU9TGQmWWee38_CdMfSJFgQo' },
  { label: 'Watches',         q: 'sub=Watches',  img: 'https://lh3.googleusercontent.com/aida-public/AB6AXuCtZKacjpxCIHrTxtG89506aTilfDPDHP06x8bg-kh3z0ss48Fg14RaSpb5bPxJHJAE99k7jE2PD6csngHufurJs6LEOBz1mqEyPHJCTkjOEseD8PRnBcweLqZQieyGrlIAXppMey-qo6yiJ90uJYgWZiKI1a6crcHfW5y-Y01hGXyM9lYSNz0xbEfeqNP9FwA_64ho0t3wZlpISuIvpvhNMFHLPnWqK_EDFeU7bC3GeGtYRl5VVfkC_U18n-jvs4G3lb4u8u4fnls' },
];

// ── Lazy image with shimmer skeleton ─────────────────────────────────────────
function LazyImg({ src, alt, className }: { src: string; alt: string; className?: string }) {
  const [loaded, setLoaded] = useState(false);
  const [err, setErr]       = useState(false);
  return (
    <div className={`relative w-full h-full ${!loaded ? 'animate-shimmer' : ''}`}>
      {!err && (
        <img
          loading="lazy"
          src={src}
          alt={alt}
          className={`absolute inset-0 w-full h-full object-cover transition-opacity duration-300 ${loaded ? 'opacity-100' : 'opacity-0'} ${className ?? ''}`}
          onLoad={() => setLoaded(true)}
          onError={() => { setErr(true); setLoaded(true); }}
        />
      )}
    </div>
  );
}

export default function Home() {
  const navigate = useNavigate();
  const [featured,    setFeatured]    = useState<Product[]>([]);
  const [newArrivals, setNewArrivals] = useState<Product[]>([]);
  const [banners,     setBanners]     = useState<any[]>(FALLBACK_SLIDES);
  const [categories,  setCategories]  = useState<any[]>(FALLBACK_CATS);
  const [heroIdx,     setHeroIdx]     = useState(0);
  const [copied,      setCopied]      = useState('');
  const [loading,     setLoading]     = useState(true);

  useEffect(() => {
    const load = async () => {
      try {
        const [fRes, nRes, banRes, catRes] = await Promise.all([
          productsApi.getAll({ featured: true }),
          productsApi.getAll({ is_new: true }),
          fetch('/api/banners').then(r => r.json()),
          fetch('/api/categories').then(r => r.json()),
        ]);
        if (fRes.data.ok) setFeatured(fRes.data.data || []);
        if (nRes.data.ok) setNewArrivals(nRes.data.data || []);
        if (banRes.ok && banRes.data?.length) setBanners(banRes.data);
        if (catRes.ok && catRes.data?.length) setCategories(catRes.data);
      } catch {}
      setLoading(false);
    };
    load();
  }, []);

  // Auto-advance hero every 4 s
  useEffect(() => {
    if (!banners.length) return;
    const t = setInterval(() => setHeroIdx(i => (i + 1) % banners.length), 4000);
    return () => clearInterval(t);
  }, [banners.length]);

  const copyCoupon = (code: string) => {
    navigator.clipboard.writeText(code).catch(() => {});
    setCopied(code);
    setTimeout(() => setCopied(''), 2000);
  };

  const slide = banners[heroIdx] || FALLBACK_SLIDES[0];

  // Merge DB categories with fallback images for the circle row
  const displayCats = categories.map(cat => {
    const fb = FALLBACK_CATS.find(f => f.name === cat.name);
    return { ...cat, image: cat.image_url || cat.image || fb?.image || '', color: cat.color || fb?.color, icon: cat.icon || fb?.icon };
  });

  return (
    <div style={{ background: '#f9f9f8' }} className="pb-4">

      {/* ── Category Circles (matching original) ────────────────────────────── */}
      <section className="py-5 overflow-x-auto scrollbar-hide flex gap-4 px-5 bg-surface">
        {displayCats.map(cat => (
          <button
            key={cat.name}
            onClick={() => navigate(`/products?cat=${cat.name}`)}
            className="flex flex-col items-center flex-shrink-0 gap-2"
          >
            <div className="w-20 h-20 squircle overflow-hidden bg-surface-container shadow-sm border-2 border-[#d67a73]/20">
              {cat.image ? (
                <LazyImg src={cat.image} alt={cat.name} />
              ) : (
                <div className={`w-full h-full bg-gradient-to-b ${cat.color || 'from-gray-100 to-gray-50'} flex items-center justify-center`}>
                  <span className="text-3xl">{cat.icon}</span>
                </div>
              )}
            </div>
            <span className="text-[10px] font-label uppercase tracking-widest text-on-surface-variant">{cat.name}</span>
          </button>
        ))}
      </section>

      {/* ── Hero Slider — portrait, text overlay at bottom ─────────────────── */}
      <section className="px-4 py-6 relative">
        <div className="relative w-full aspect-[4/5] squircle overflow-hidden bg-surface-container-low shadow-lg">
          {slide.image_url && <LazyImg src={slide.image_url} alt={slide.title} />}
          <div className="absolute inset-0 bg-gradient-to-t from-black/60 to-transparent flex flex-col justify-end p-8 text-white">
            <p className="font-serif italic text-lg opacity-90">{slide.subtitle}</p>
            <h1 className="text-4xl font-bold leading-tight mb-1 uppercase tracking-tighter">{slide.title}</h1>
            {slide.body && <p className="text-sm uppercase tracking-[.15em] mb-5 opacity-80">{slide.body}</p>}
            <button
              onClick={() => navigate(slide.cta_url || '/products')}
              className="self-start bg-white text-primary font-bold text-sm px-6 py-2.5 rounded-full hover:bg-primary hover:text-white transition-colors"
            >
              {slide.cta_text || 'Shop Now'}
            </button>
            <div className="flex gap-1 mt-5">
              {banners.map((_, i) => (
                <button key={i} onClick={() => setHeroIdx(i)}
                  className={`h-1 rounded-full transition-all ${i === heroIdx ? 'bg-primary w-8' : 'bg-white/40 w-2'}`} />
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* ── Coupons — ticket style (matching original) ─────────────────────── */}
      <section className="mb-6 overflow-hidden">
        <div className="flex gap-4 overflow-x-auto px-4 pb-3 scrollbar-hide snap-x">
          {COUPONS.map(c => (
            <div key={c.code} className="flex-shrink-0 w-[85%] max-w-[400px] snap-center">
              <div className={`relative ${c.bg} h-32 flex items-center rounded-xl shadow-md overflow-hidden`}>
                <div className="absolute -left-3 top-1/2 -translate-y-1/2 w-6 h-6 rounded-full bg-[#f9f9f8] z-20" />
                <div className="absolute -right-3 top-1/2 -translate-y-1/2 w-6 h-6 rounded-full bg-[#f9f9f8] z-20" />
                <div className="relative z-10 flex w-full h-full items-center text-white">
                  <div className="flex flex-col items-center justify-center border-r border-white/30 border-dashed px-6 h-20">
                    <span className="text-[10px] uppercase font-bold tracking-tighter self-start">{c.label}</span>
                    <div className="flex items-baseline">
                      <span className="text-4xl font-bold">{c.value}</span>
                      <span className="text-xs ml-1 font-bold">{c.unit}</span>
                    </div>
                  </div>
                  <div
                    className="flex-grow pl-6 flex flex-col justify-center cursor-pointer"
                    onClick={() => copyCoupon(c.code)}
                  >
                    <p className="text-sm font-medium opacity-90">{c.desc}</p>
                    <p className="text-lg font-bold tracking-widest mt-1">
                      <span className="opacity-70 font-normal text-[10px] uppercase block">Code:</span>
                      {copied === c.code ? '✓ Copied!' : c.code}
                    </p>
                  </div>
                </div>
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* ── Featured Products ─────────────────────────────────────────────── */}
      <section className="px-4 mb-8">
        <div className="flex justify-between items-center mb-5 px-1">
          <h3 className="font-serif text-xl italic">Featured Picks</h3>
          <button onClick={() => navigate('/products?featured=true')}
            className="text-[10px] font-label uppercase tracking-widest underline underline-offset-4 decoration-primary text-primary">
            View All
          </button>
        </div>
        {loading ? (
          <div className="grid grid-cols-2 gap-3">
            {[...Array(4)].map((_, i) => (
              <div key={i} className="bg-white rounded-[1.25rem] overflow-hidden">
                <div className="aspect-[3/4] animate-shimmer" />
                <div className="p-2.5 space-y-2">
                  <div className="h-3 bg-gray-100 rounded animate-shimmer" />
                  <div className="h-4 bg-gray-100 rounded animate-shimmer w-3/4" />
                </div>
              </div>
            ))}
          </div>
        ) : (
          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-3">
            {featured.slice(0, 6).map(p => <ProductCard key={p.id} product={p} />)}
          </div>
        )}
      </section>

      {/* ── New Arrivals ───────────────────────────────────────────────────── */}
      <section className="px-4 mb-8">
        <div className="flex justify-between items-center mb-5 px-1">
          <h3 className="font-serif text-xl italic">New Arrivals</h3>
          <button onClick={() => navigate('/products?is_new=true')}
            className="text-[10px] font-label uppercase tracking-widest underline underline-offset-4 decoration-primary text-primary">
            View All
          </button>
        </div>
        <div className="flex gap-3 overflow-x-auto scrollbar-hide pb-2">
          {loading
            ? [...Array(5)].map((_, i) => (
                <div key={i} className="shrink-0 w-40 bg-white rounded-[1.25rem] overflow-hidden">
                  <div className="aspect-[3/4] animate-shimmer" />
                  <div className="p-2 space-y-1.5">
                    <div className="h-3 bg-gray-100 rounded animate-shimmer" />
                    <div className="h-3 bg-gray-100 rounded animate-shimmer w-2/3" />
                  </div>
                </div>
              ))
            : newArrivals.slice(0, 8).map(p => (
                <div key={p.id} className="shrink-0 w-40">
                  <ProductCard product={p} />
                </div>
              ))
          }
        </div>
      </section>

      {/* ── Curated Collections sub-category grid (matching original) ─────── */}
      <section className="px-4 mb-8">
        <div className="flex justify-between items-center mb-5 px-1">
          <h3 className="font-serif text-xl italic">Curated Collections</h3>
          <button onClick={() => navigate('/products')}
            className="text-[10px] font-label uppercase tracking-widest underline underline-offset-4 decoration-primary text-primary">
            View All
          </button>
        </div>
        <div className="grid grid-cols-5 gap-x-3 gap-y-6">
          {SUB_CATS.map(sc => (
            <button key={sc.label} onClick={() => navigate(`/products?${sc.q}`)}
              className="flex flex-col items-center gap-2">
              <div className="aspect-square w-full squircle bg-surface-container-lowest overflow-hidden shadow-sm">
                <LazyImg src={sc.img} alt={sc.label} />
              </div>
              <span className="text-[9px] font-bold uppercase text-center leading-tight tracking-tighter text-on-surface">
                {sc.label}
              </span>
            </button>
          ))}
        </div>
      </section>

    </div>
  );
}
