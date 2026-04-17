import { useState, useEffect } from 'react';

const fmt = (v: string) => v ? new Date(v).toLocaleString('en-IN', { day:'2-digit', month:'short', hour:'2-digit', minute:'2-digit' }) : '—';
const pct = (a: number, b: number) => b > 0 ? Math.round((a / b) * 100) + '%' : '0%';

export default function AnalyticsAdmin() {
  const [data, setData] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [tab, setTab] = useState<'overview' | 'visitors' | 'payment'>('overview');

  const load = async () => {
    setLoading(true);
    try {
      const r = await fetch('/api/analytics/dashboard', { headers: { Authorization: `Bearer ${localStorage.getItem('vgt_token')}` } });
      const d = await r.json();
      if (d.ok) setData(d.data);
    } catch {}
    setLoading(false);
  };
  useEffect(() => { load(); }, []);

  if (loading) return (
    <div className="space-y-3">
      {[1,2,3,4].map(i => <div key={i} className="h-24 bg-white rounded-2xl animate-shimmer" />)}
    </div>
  );

  if (!data) return <div className="text-gray-400 p-8 text-center">No analytics data yet</div>;

  const { overview, funnel, topPages, dailyTraffic, topReferrers, recentVisitors, paymentVisitors } = data;

  return (
    <div className="max-w-screen-lg">
      <div className="flex items-center justify-between mb-5">
        <h1 className="font-serif text-2xl font-semibold">Analytics</h1>
        <button onClick={load} className="flex items-center gap-1 text-sm text-gray-500 hover:text-primary">
          <span className="material-symbols-outlined text-base">refresh</span> Refresh
        </button>
      </div>

      {/* Overview cards */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-3 mb-5">
        {[
          { label: 'Total Page Views', value: overview.totalVisits, icon: 'visibility', color: 'text-blue-600 bg-blue-50' },
          { label: 'Today\'s Visits', value: overview.todayVisits, icon: 'today', color: 'text-emerald-600 bg-emerald-50' },
          { label: 'Unique Visitors', value: overview.uniqueVisitors, icon: 'person', color: 'text-purple-600 bg-purple-50' },
          { label: 'Purchases', value: funnel.purchases, icon: 'shopping_bag', color: 'text-primary bg-primary/10' },
        ].map(c => (
          <div key={c.label} className="bg-white rounded-2xl p-4">
            <div className={`w-9 h-9 rounded-xl ${c.color} flex items-center justify-center mb-2`}>
              <span className="material-symbols-outlined text-base">{c.icon}</span>
            </div>
            <p className="text-2xl font-bold">{c.value || 0}</p>
            <p className="text-xs text-gray-500">{c.label}</p>
          </div>
        ))}
      </div>

      {/* Funnel */}
      <div className="bg-white rounded-2xl p-5 mb-5">
        <h2 className="font-semibold mb-4">Checkout Funnel</h2>
        <div className="flex items-end gap-2">
          {[
            { label: 'Product Views', value: funnel.productViews, color: 'bg-blue-400' },
            { label: 'Cart Adds', value: funnel.cartAdds, color: 'bg-amber-400' },
            { label: 'Checkout', value: funnel.checkouts, color: 'bg-orange-400' },
            { label: 'Payment Page', value: funnel.payments, color: 'bg-rose-400' },
            { label: 'Purchased', value: funnel.purchases, color: 'bg-emerald-500' },
          ].map((f, i, arr) => {
            const maxVal = arr[0].value || 1;
            const height = Math.max(20, Math.round((f.value / maxVal) * 120));
            return (
              <div key={f.label} className="flex-1 text-center">
                <p className="text-xs font-bold mb-1">{f.value || 0}</p>
                <div className={`${f.color} rounded-t-lg mx-auto`} style={{ height: `${height}px` }} />
                <p className="text-xs text-gray-500 mt-1 leading-tight">{f.label}</p>
                {i > 0 && <p className="text-xs text-gray-400">{pct(f.value, arr[0].value)}</p>}
              </div>
            );
          })}
        </div>
      </div>

      {/* Tabs */}
      <div className="flex gap-2 mb-4">
        {(['overview', 'visitors', 'payment'] as const).map(t => (
          <button key={t} onClick={() => setTab(t)}
            className={`px-4 py-2 rounded-xl text-sm font-medium capitalize transition-colors ${tab === t ? 'bg-primary text-white' : 'bg-white text-gray-500 hover:bg-gray-50'}`}>
            {t === 'payment' ? `Payment Visitors (${paymentVisitors?.length || 0})` : t === 'visitors' ? `Recent Visitors (${recentVisitors?.length || 0})` : 'Top Pages'}
          </button>
        ))}
      </div>

      {tab === 'overview' && (
        <div className="grid md:grid-cols-2 gap-4">
          {/* Top pages */}
          <div className="bg-white rounded-2xl p-5">
            <h2 className="font-semibold mb-3">Top Pages</h2>
            <div className="space-y-2">
              {(topPages || []).slice(0, 10).map((p: any, i: number) => (
                <div key={i} className="flex items-center gap-2">
                  <span className="text-xs text-gray-400 w-4">{i+1}</span>
                  <span className="flex-1 text-sm text-gray-700 truncate">{p.page}</span>
                  <span className="text-xs text-gray-500 shrink-0">{p.visits} visits</span>
                  <span className="text-xs text-gray-400 shrink-0">~{Math.round(p.avg_duration || 0)}s</span>
                </div>
              ))}
              {!topPages?.length && <p className="text-sm text-gray-400">No data yet</p>}
            </div>
          </div>
          {/* Top referrers */}
          <div className="bg-white rounded-2xl p-5">
            <h2 className="font-semibold mb-3">Traffic Sources</h2>
            <div className="space-y-2">
              {(topReferrers || []).map((r: any, i: number) => (
                <div key={i} className="flex items-center gap-2">
                  <span className="flex-1 text-sm text-gray-700 truncate">{r.referrer || 'Direct'}</span>
                  <span className="text-xs text-gray-500">{r.cnt} visits</span>
                </div>
              ))}
              {!topReferrers?.length && <p className="text-sm text-gray-400">All direct traffic</p>}
            </div>
          </div>
        </div>
      )}

      {tab === 'visitors' && (
        <div className="bg-white rounded-2xl overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead className="bg-gray-50 text-xs text-gray-500 uppercase">
                <tr>
                  <th className="px-4 py-3 text-left">IP</th>
                  <th className="px-4 py-3 text-left">User</th>
                  <th className="px-4 py-3 text-left">Pages</th>
                  <th className="px-4 py-3 text-left">Referrer</th>
                  <th className="px-4 py-3 text-left">Time</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-50">
                {(recentVisitors || []).map((v: any, i: number) => (
                  <tr key={i} className="hover:bg-gray-50">
                    <td className="px-4 py-3 font-mono text-xs">{v.ip}</td>
                    <td className="px-4 py-3">
                      {v.user_name ? (
                        <div>
                          <p className="font-medium text-xs">{v.user_name}</p>
                          <p className="text-gray-400 text-xs">{v.user_email}</p>
                        </div>
                      ) : <span className="text-gray-400 text-xs">Guest</span>}
                    </td>
                    <td className="px-4 py-3 text-xs">{v.page_views} views</td>
                    <td className="px-4 py-3 text-xs text-gray-500 truncate max-w-[150px]">{v.referrer || 'Direct'}</td>
                    <td className="px-4 py-3 text-xs text-gray-400">{fmt(v.last_seen_at)}</td>
                  </tr>
                ))}
                {!recentVisitors?.length && (
                  <tr><td colSpan={5} className="px-4 py-8 text-center text-gray-400">No visitors tracked yet</td></tr>
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {tab === 'payment' && (
        <div>
          <p className="text-xs text-gray-500 mb-3">Users who reached the payment page — showing who was close to purchasing</p>
          <div className="bg-white rounded-2xl overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead className="bg-gray-50 text-xs text-gray-500 uppercase">
                  <tr>
                    <th className="px-4 py-3 text-left">IP</th>
                    <th className="px-4 py-3 text-left">User</th>
                    <th className="px-4 py-3 text-left">Referrer</th>
                    <th className="px-4 py-3 text-right">Pages</th>
                    <th className="px-4 py-3 text-left">Last Page</th>
                    <th className="px-4 py-3 text-left">Time</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-50">
                  {(paymentVisitors || []).map((v: any, i: number) => (
                    <tr key={i} className="hover:bg-gray-50">
                      <td className="px-4 py-3 font-mono text-xs">{v.ip}</td>
                      <td className="px-4 py-3">
                        {v.user_name ? (
                          <div>
                            <p className="font-medium text-xs">{v.user_name}</p>
                            <p className="text-gray-400 text-xs">{v.user_email}</p>
                          </div>
                        ) : <span className="bg-gray-100 text-gray-500 text-xs px-2 py-0.5 rounded-full">Guest</span>}
                      </td>
                      <td className="px-4 py-3 text-xs text-gray-500">{v.referrer || 'Direct'}</td>
                      <td className="px-4 py-3 text-right text-xs">{v.page_count}</td>
                      <td className="px-4 py-3 text-xs text-gray-500 truncate max-w-[150px]">{v.last_page}</td>
                      <td className="px-4 py-3 text-xs text-gray-400">{fmt(v.created_at)}</td>
                    </tr>
                  ))}
                  {!paymentVisitors?.length && (
                    <tr><td colSpan={6} className="px-4 py-8 text-center text-gray-400">No payment page visitors yet</td></tr>
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
