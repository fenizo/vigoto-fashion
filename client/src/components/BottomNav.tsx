import { useNavigate, useLocation } from 'react-router-dom';
import { useApp } from '../context/AppContext';

const NAV = [
  { label: 'Home',      icon: 'home',          path: '/' },
  { label: 'Under 999', icon: 'sell',           path: '/products?maxPrice=999' },
  { label: 'Beauty',    icon: 'auto_awesome',   path: '/products?cat=Beauty' },
  { label: 'Profile',   icon: 'person',         path: '/profile' },
];

export default function BottomNav() {
  const navigate  = useNavigate();
  const location  = useLocation();
  const { cartCount } = useApp();

  const isActive = (path: string) =>
    path === '/'
      ? location.pathname === '/'
      : location.pathname + location.search === path ||
        location.pathname.startsWith(path.split('?')[0]);

  return (
    <nav
      className="fixed bottom-0 left-0 w-full z-50 flex justify-around items-center pt-3 pb-7 px-4 md:hidden"
      style={{
        background: '#f9f9f8',
        borderTop: '1px solid rgba(173,179,178,0.2)',
        boxShadow: '0 -4px 20px rgba(45,52,51,0.06)',
      }}
    >
      {NAV.map(item => {
        const active = isActive(item.path);
        return (
          <button
            key={item.label}
            onClick={() => navigate(item.path)}
            className={`flex flex-col items-center scale-95 transition-transform relative ${active ? 'text-primary font-bold' : 'text-[#5f5e5e]/50 hover:text-primary'}`}
          >
            <span
              className="material-symbols-outlined text-[22px]"
              style={{ fontVariationSettings: active ? "'FILL' 1" : "'FILL' 0" }}
            >
              {item.icon}
            </span>
            {/* cart badge on shopping icon if needed */}
            {item.icon === 'shopping_bag' && cartCount > 0 && (
              <span className="absolute -top-1 -right-1 min-w-[16px] h-4 bg-primary text-white text-[9px] font-bold rounded-full flex items-center justify-center px-0.5">
                {cartCount > 9 ? '9+' : cartCount}
              </span>
            )}
            <span className="text-[10px] uppercase tracking-[.05em] mt-1">{item.label}</span>
          </button>
        );
      })}
    </nav>
  );
}
