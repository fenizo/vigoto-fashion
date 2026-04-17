import { useState, useRef, useEffect } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { useApp } from '../context/AppContext';

// Module-level cache so every page doesn't re-fetch
let _logoCache: string | null = undefined as any;
let _siteNameCache: string | null = null;

export default function Header() {
  const navigate = useNavigate();
  const { cartCount, user } = useApp();
  const [searchOpen,  setSearchOpen]  = useState(false);
  const [searchValue, setSearchValue] = useState('');
  const [logoUrl,     setLogoUrl]     = useState<string>(_logoCache ?? '');
  const [siteName,    setSiteName]    = useState<string>(_siteNameCache ?? 'Vigoto');
  const inputRef = useRef<HTMLInputElement>(null);

  // Fetch logo / site name from settings
  useEffect(() => {
    if (_logoCache !== undefined) return;
    fetch('/api/settings')
      .then(r => r.json())
      .then(d => {
        if (d.ok) {
          const url  = d.data.logo_url  || '';
          const name = d.data.site_name || 'Vigoto';
          _logoCache     = url;
          _siteNameCache = name;
          setLogoUrl(url);
          setSiteName(name);
        }
      })
      .catch(() => { _logoCache = ''; });
  }, []);

  useEffect(() => {
    if (searchOpen) inputRef.current?.focus();
  }, [searchOpen]);

  const handleSearch = (e: React.FormEvent) => {
    e.preventDefault();
    if (searchValue.trim()) {
      navigate(`/products?q=${encodeURIComponent(searchValue.trim())}`);
      setSearchOpen(false);
      setSearchValue('');
    }
  };

  const closeSearch = () => { setSearchOpen(false); setSearchValue(''); };

  return (
    <>
      {/* Search overlay */}
      {searchOpen && (
        <div
          className="fixed inset-0 z-[200] flex backdrop-blur-sm"
          style={{ background: 'rgba(45,52,51,0.5)' }}
          onClick={e => { if (e.target === e.currentTarget) closeSearch(); }}
        >
          <div className="w-full max-w-lg mx-auto mt-16 px-4">
            <form onSubmit={handleSearch} className="bg-white rounded-2xl p-4 shadow-xl">
              <div className="flex items-center gap-3 border-b pb-3 mb-1" style={{ borderColor: '#adb3b2' }}>
                <span className="material-symbols-outlined text-primary">search</span>
                <input
                  ref={inputRef}
                  value={searchValue}
                  onChange={e => setSearchValue(e.target.value)}
                  placeholder="Search dresses, shoes, beauty…"
                  className="flex-1 outline-none text-[15px] bg-transparent"
                  style={{ color: '#2d3433' }}
                />
                <button type="button" onClick={closeSearch}
                  className="material-symbols-outlined"
                  style={{ color: '#5a6060' }}>
                  close
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Header bar */}
      <header
        className="sticky top-0 z-50 border-b backdrop-blur-md"
        style={{
          background: 'rgba(249,249,248,0.9)',
          borderColor: 'rgba(173,179,178,0.1)',
          color: '#5f5e5e',
        }}
      >
        <div className="flex justify-between items-center w-full px-5 py-3.5">
          {/* Logo */}
          <Link to="/" className="flex items-center">
            {logoUrl ? (
              <img src={logoUrl} alt={siteName} className="h-9 w-auto max-w-[160px] object-contain" />
            ) : (
              <span className="font-serif text-xl font-semibold text-primary tracking-wide">{siteName}</span>
            )}
          </Link>

          {/* Right icons */}
          <div className="flex items-center gap-5">
            <button onClick={() => setSearchOpen(true)}
              className="material-symbols-outlined text-[22px] hover:text-primary transition-colors"
              style={{ color: '#2d3433' }}>
              search
            </button>

            <button onClick={() => navigate('/wishlist')}
              className="material-symbols-outlined text-[22px] hover:text-primary transition-colors"
              style={{ color: '#2d3433' }}>
              favorite
            </button>

            <button onClick={() => navigate('/cart')} className="relative">
              <span
                className="material-symbols-outlined text-[22px] hover:text-primary transition-colors"
                style={{ color: '#2d3433' }}>
                shopping_bag
              </span>
              {cartCount > 0 && (
                <span className="absolute -top-1 -right-1.5 min-w-[16px] h-4 bg-primary text-white text-[9px] font-bold rounded-full flex items-center justify-center px-0.5">
                  {cartCount > 99 ? '99+' : cartCount}
                </span>
              )}
            </button>

            <button onClick={() => navigate(user ? '/profile' : '/login')}
              className="material-symbols-outlined text-[22px] hover:text-primary transition-colors hidden sm:block"
              style={{ color: '#2d3433' }}>
              person
            </button>
          </div>
        </div>
      </header>
    </>
  );
}
