import { useState } from 'react';
import { NavLink, Outlet, useNavigate } from 'react-router-dom';
import { useApp } from '../../context/AppContext';
import Toast from '../../components/Toast';

const NAV_ITEMS = [
  { path: '/admin', label: 'Dashboard', icon: 'dashboard', end: true },
  { path: '/admin/products', label: 'Products', icon: 'inventory_2', end: false },
  { path: '/admin/orders', label: 'Orders', icon: 'receipt_long', end: false },
  { path: '/admin/coupons', label: 'Coupons', icon: 'confirmation_number', end: false },
  { path: '/admin/categories', label: 'Categories', icon: 'category', end: false },
  { path: '/admin/banners', label: 'Banners', icon: 'view_carousel', end: false },
  { path: '/admin/users', label: 'Users', icon: 'group', end: false },
  { path: '/admin/analytics', label: 'Analytics', icon: 'bar_chart', end: false },
  { path: '/admin/settings', label: 'Settings', icon: 'settings', end: false },
];

export default function AdminLayout() {
  const { user, logout } = useApp();
  const navigate = useNavigate();
  const [sidebarOpen, setSidebarOpen] = useState(false);

  const handleLogout = () => { logout(); navigate('/login'); };

  const Sidebar = () => (
    <aside className="w-60 bg-gray-900 text-white flex flex-col h-screen sticky top-0">
      <div className="p-5 border-b border-gray-800">
        <h1 className="font-serif text-xl font-semibold text-primary">Vigoto</h1>
        <p className="text-xs text-gray-400 mt-0.5">Admin Panel</p>
      </div>

      <nav className="flex-1 p-3 space-y-1">
        {NAV_ITEMS.map(item => (
          <NavLink
            key={item.path}
            to={item.path}
            end={item.end}
            onClick={() => setSidebarOpen(false)}
            className={({ isActive }) =>
              `flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm font-medium transition-colors
              ${isActive ? 'bg-primary text-white' : 'text-gray-400 hover:bg-gray-800 hover:text-white'}`
            }
          >
            <span className="material-symbols-outlined text-xl">{item.icon}</span>
            {item.label}
          </NavLink>
        ))}
      </nav>

      <div className="p-4 border-t border-gray-800">
        <div className="flex items-center gap-2 mb-3">
          <div className="w-8 h-8 bg-primary/20 rounded-full flex items-center justify-center">
            <span className="text-primary font-bold text-sm">{user?.name[0]}</span>
          </div>
          <div className="flex-1 min-w-0">
            <p className="text-sm font-medium truncate">{user?.name}</p>
            <p className="text-xs text-gray-400">Admin</p>
          </div>
        </div>
        <button onClick={handleLogout} className="w-full flex items-center gap-2 text-sm text-gray-400 hover:text-white px-2 py-1.5">
          <span className="material-symbols-outlined text-base">logout</span>
          Sign Out
        </button>
      </div>
    </aside>
  );

  return (
    <div className="flex h-screen bg-gray-50 overflow-hidden">
      {/* Desktop sidebar */}
      <div className="hidden md:block shrink-0">
        <Sidebar />
      </div>

      {/* Mobile sidebar */}
      {sidebarOpen && (
        <div className="fixed inset-0 z-50 flex md:hidden">
          <div className="flex-1 bg-black/50" onClick={() => setSidebarOpen(false)} />
          <div className="shrink-0">
            <Sidebar />
          </div>
        </div>
      )}

      {/* Main content */}
      <div className="flex-1 overflow-y-auto">
        {/* Mobile header */}
        <div className="md:hidden sticky top-0 bg-white border-b border-gray-100 px-4 h-14 flex items-center gap-3 z-10">
          <button onClick={() => setSidebarOpen(true)}>
            <span className="material-symbols-outlined text-2xl">menu</span>
          </button>
          <span className="font-serif text-lg font-semibold text-primary">Vigoto Admin</span>
        </div>

        <main className="p-4 md:p-6">
          <Outlet />
        </main>
      </div>

      <Toast />
    </div>
  );
}
