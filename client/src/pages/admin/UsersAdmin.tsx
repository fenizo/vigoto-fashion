import { useState, useEffect } from 'react';
import { adminApi } from '../../api/client';

export default function UsersAdmin() {
  const [users, setUsers] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [selected, setSelected] = useState<any | null>(null);

  const load = async () => {
    setLoading(true);
    try { const r = await adminApi.getUsers(); if (r.data.ok) setUsers(r.data.data || []); } catch {}
    setLoading(false);
  };
  useEffect(() => { load(); }, []);

  const filtered = users.filter(u =>
    u.name?.toLowerCase().includes(search.toLowerCase()) ||
    u.email?.toLowerCase().includes(search.toLowerCase()) ||
    u.phone?.includes(search)
  );

  const fmt = (v: string) => v ? new Date(v).toLocaleDateString('en-IN', { day:'2-digit', month:'short', year:'numeric' }) : '—';
  const fmtCur = (v: number) => v > 0 ? `₹${Number(v).toLocaleString('en-IN')}` : '₹0';

  return (
    <div className="max-w-screen-lg">
      <div className="flex items-center justify-between mb-5">
        <h1 className="font-serif text-2xl font-semibold">Users ({users.length})</h1>
      </div>

      <input value={search} onChange={e => setSearch(e.target.value)}
        placeholder="Search by name, email or phone..."
        className="w-full max-w-sm px-4 py-2 text-sm border border-gray-200 rounded-xl outline-none focus:border-primary mb-4" />

      {loading ? (
        <div className="space-y-2">{[1,2,3,4].map(i => <div key={i} className="h-16 bg-white rounded-xl animate-shimmer" />)}</div>
      ) : (
        <div className="bg-white rounded-2xl overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead className="bg-gray-50 text-xs text-gray-500 uppercase tracking-wide">
                <tr>
                  <th className="px-4 py-3 text-left">User</th>
                  <th className="px-4 py-3 text-left">Phone</th>
                  <th className="px-4 py-3 text-right">Orders</th>
                  <th className="px-4 py-3 text-right">Spent</th>
                  <th className="px-4 py-3 text-left">Last Order</th>
                  <th className="px-4 py-3 text-left">Joined</th>
                  <th className="px-4 py-3 text-center">Role</th>
                  <th className="px-4 py-3"></th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-50">
                {filtered.map(u => (
                  <tr key={u.id} className="hover:bg-gray-50">
                    <td className="px-4 py-3">
                      <div className="flex items-center gap-2">
                        <div className="w-8 h-8 rounded-full bg-primary/10 flex items-center justify-center shrink-0">
                          <span className="text-primary font-bold text-xs">{u.name?.[0]?.toUpperCase()}</span>
                        </div>
                        <div>
                          <p className="font-medium">{u.name}</p>
                          <p className="text-xs text-gray-400">{u.email}</p>
                        </div>
                      </div>
                    </td>
                    <td className="px-4 py-3 text-gray-500">{u.phone || '—'}</td>
                    <td className="px-4 py-3 text-right font-medium">{u.order_count || 0}</td>
                    <td className="px-4 py-3 text-right font-medium text-emerald-700">{fmtCur(u.total_spent)}</td>
                    <td className="px-4 py-3 text-gray-500 text-xs">
                      {u.last_order_at ? (
                        <span>
                          {fmt(u.last_order_at)}
                          <span className={`ml-1 px-1.5 py-0.5 rounded-full text-[10px] font-medium
                            ${u.last_order_status === 'delivered' ? 'bg-emerald-50 text-emerald-700' :
                              u.last_order_status === 'cancelled' ? 'bg-red-50 text-red-600' :
                              'bg-amber-50 text-amber-700'}`}>
                            {u.last_order_status}
                          </span>
                        </span>
                      ) : '—'}
                    </td>
                    <td className="px-4 py-3 text-gray-400 text-xs">{fmt(u.created_at)}</td>
                    <td className="px-4 py-3 text-center">
                      <span className={`text-xs px-2 py-0.5 rounded-full ${u.role === 'admin' ? 'bg-purple-50 text-purple-700' : 'bg-gray-100 text-gray-500'}`}>
                        {u.role}
                      </span>
                    </td>
                    <td className="px-4 py-3">
                      <button onClick={() => setSelected(u)}
                        className="text-xs text-primary hover:underline">View</button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* User detail modal */}
      {selected && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
          <div className="bg-white rounded-3xl w-full max-w-md max-h-[85vh] overflow-y-auto p-6">
            <div className="flex items-center justify-between mb-4">
              <h2 className="font-semibold text-lg">User Details</h2>
              <button onClick={() => setSelected(null)}>
                <span className="material-symbols-outlined">close</span>
              </button>
            </div>
            <div className="flex items-center gap-3 mb-4 p-3 bg-gray-50 rounded-2xl">
              <div className="w-12 h-12 rounded-full bg-primary/10 flex items-center justify-center">
                <span className="text-primary font-bold text-lg">{selected.name?.[0]?.toUpperCase()}</span>
              </div>
              <div>
                <p className="font-semibold">{selected.name}</p>
                <p className="text-sm text-gray-500">{selected.email}</p>
                <p className="text-sm text-gray-500">{selected.phone || 'No phone'}</p>
              </div>
            </div>
            <div className="grid grid-cols-3 gap-3 mb-4">
              <div className="bg-gray-50 rounded-xl p-3 text-center">
                <p className="text-xl font-bold">{selected.order_count || 0}</p>
                <p className="text-xs text-gray-500">Orders</p>
              </div>
              <div className="bg-emerald-50 rounded-xl p-3 text-center">
                <p className="text-xl font-bold text-emerald-700">{fmtCur(selected.total_spent)}</p>
                <p className="text-xs text-gray-500">Total Spent</p>
              </div>
              <div className="bg-gray-50 rounded-xl p-3 text-center">
                <p className="text-xs font-bold capitalize">{selected.role}</p>
                <p className="text-xs text-gray-500">Role</p>
              </div>
            </div>
            <div className="text-xs text-gray-400 mb-4">
              Joined: {fmt(selected.created_at)}
              {selected.last_order_at && <> · Last order: {fmt(selected.last_order_at)}</>}
            </div>
            <button onClick={() => setSelected(null)}
              className="w-full py-2.5 bg-primary text-white rounded-xl text-sm font-semibold">
              Close
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
