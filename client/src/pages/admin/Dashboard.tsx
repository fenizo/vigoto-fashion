import { useState, useEffect } from 'react';
import { adminApi } from '../../api/client';
import type { DashboardData } from '../../types';

const STATUS_COLORS: Record<string, string> = {
  processing: 'bg-amber-50 text-amber-700',
  shipped: 'bg-blue-50 text-blue-700',
  delivered: 'bg-emerald-50 text-emerald-700',
  cancelled: 'bg-red-50 text-red-700',
};

export default function Dashboard() {
  const [data, setData] = useState<DashboardData | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    adminApi.getDashboard()
      .then(res => { if (res.data.ok) setData(res.data.data || null); })
      .catch(() => {})
      .finally(() => setLoading(false));
  }, []);

  if (loading) {
    return (
      <div className="space-y-4">
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
          {[1,2,3,4].map(i => <div key={i} className="h-24 bg-white rounded-2xl animate-shimmer" />)}
        </div>
        <div className="h-48 bg-white rounded-2xl animate-shimmer" />
      </div>
    );
  }

  if (!data) return <div className="text-gray-400 text-center py-10">Failed to load dashboard</div>;

  const { stats, revenueChart, topProducts, recentOrders, categoryRevenue } = data;

  const maxRevenue = Math.max(...(revenueChart.map(r => Number(r.revenue)) || [1]));

  return (
    <div className="space-y-5 max-w-screen-lg">
      <h1 className="font-serif text-2xl font-semibold">Dashboard</h1>

      {/* Stat cards */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        {[
          { label: 'Total Orders', value: stats.totalOrders, icon: 'receipt_long', color: 'text-blue-600 bg-blue-50' },
          { label: 'Revenue', value: `₹${Number(stats.totalRevenue).toLocaleString()}`, icon: 'currency_rupee', color: 'text-emerald-600 bg-emerald-50' },
          { label: 'Users', value: stats.totalUsers, icon: 'group', color: 'text-purple-600 bg-purple-50' },
          { label: 'Products', value: stats.totalProducts, icon: 'inventory_2', color: 'text-amber-600 bg-amber-50' },
        ].map(s => (
          <div key={s.label} className="bg-white rounded-2xl p-4">
            <div className={`w-10 h-10 rounded-xl ${s.color} flex items-center justify-center mb-3`}>
              <span className="material-symbols-outlined text-xl">{s.icon}</span>
            </div>
            <p className="font-bold text-xl">{s.value}</p>
            <p className="text-sm text-gray-500 mt-0.5">{s.label}</p>
          </div>
        ))}
      </div>

      <div className="grid lg:grid-cols-3 gap-5">
        {/* Revenue chart */}
        <div className="lg:col-span-2 bg-white rounded-2xl p-5">
          <h2 className="font-semibold mb-4">Revenue (Last 7 Days)</h2>
          {revenueChart.length === 0 ? (
            <p className="text-gray-400 text-sm text-center py-8">No data yet</p>
          ) : (
            <div className="flex items-end gap-2 h-36">
              {revenueChart.map(r => {
                const pct = maxRevenue > 0 ? (Number(r.revenue) / maxRevenue) * 100 : 0;
                return (
                  <div key={r.date} className="flex-1 flex flex-col items-center gap-1">
                    <span className="text-[10px] text-gray-500">₹{(Number(r.revenue)/1000).toFixed(1)}k</span>
                    <div className="w-full bg-primary/80 rounded-t-lg transition-all" style={{ height: `${Math.max(pct, 4)}%` }} />
                    <span className="text-[10px] text-gray-400">
                      {new Date(r.date).toLocaleDateString('en-IN', { day: 'numeric', month: 'short' })}
                    </span>
                  </div>
                );
              })}
            </div>
          )}
        </div>

        {/* Category revenue */}
        <div className="bg-white rounded-2xl p-5">
          <h2 className="font-semibold mb-4">By Category</h2>
          <div className="space-y-3">
            {categoryRevenue.slice(0, 5).map(c => {
              const maxCat = Math.max(...categoryRevenue.map(x => Number(x.revenue)));
              const pct = maxCat > 0 ? (Number(c.revenue) / maxCat) * 100 : 0;
              return (
                <div key={c.category}>
                  <div className="flex justify-between text-xs mb-1">
                    <span className="font-medium">{c.category}</span>
                    <span className="text-gray-500">₹{Number(c.revenue).toLocaleString()}</span>
                  </div>
                  <div className="h-1.5 bg-gray-100 rounded-full">
                    <div className="h-full bg-primary rounded-full" style={{ width: `${pct}%` }} />
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </div>

      <div className="grid lg:grid-cols-2 gap-5">
        {/* Top products */}
        <div className="bg-white rounded-2xl p-5">
          <h2 className="font-semibold mb-4">Top Selling Products</h2>
          <div className="space-y-3">
            {topProducts.map((p, i) => (
              <div key={p.id} className="flex items-center gap-3">
                <span className="text-sm font-bold text-gray-300 w-5">{i + 1}</span>
                <div className="flex-1 min-w-0">
                  <p className="text-sm font-medium truncate">{p.name}</p>
                  <p className="text-xs text-gray-400">{p.sold} sold · {p.stock} in stock</p>
                </div>
                <span className="text-sm font-bold">₹{p.price.toLocaleString()}</span>
              </div>
            ))}
          </div>
        </div>

        {/* Recent orders */}
        <div className="bg-white rounded-2xl p-5">
          <h2 className="font-semibold mb-4">Recent Orders</h2>
          <div className="space-y-3">
            {recentOrders.slice(0, 6).map(o => (
              <div key={o.id} className="flex items-center gap-3">
                <div className="flex-1 min-w-0">
                  <p className="text-sm font-medium">{o.id}</p>
                  <p className="text-xs text-gray-400 truncate">{(o as any).user_name || 'Guest'}</p>
                </div>
                <div className="text-right shrink-0">
                  <p className="text-sm font-bold">₹{Number(o.total).toLocaleString()}</p>
                  <span className={`text-[10px] px-1.5 py-0.5 rounded-full ${STATUS_COLORS[o.status]}`}>
                    {o.status}
                  </span>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
