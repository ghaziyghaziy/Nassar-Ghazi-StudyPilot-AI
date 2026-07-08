import { useEffect, useState } from 'react';
import { useAuth } from '../../lib/auth';
import { supabase } from '../../lib/supabase';
import { Profile, Subscription as Sub } from '../../lib/types';
import { Badge, Spinner, EmptyState } from '../../components/ui';
import { Users, DollarSign, TrendingUp, FileText, Search } from 'lucide-react';

interface AdminRow {
  profile: Profile;
  subscription: Sub | null;
}

export default function AdminDashboard() {
  const { profile } = useAuth();
  const [rows, setRows] = useState<AdminRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [query, setQuery] = useState('');
  const [planFilter, setPlanFilter] = useState('all');

  useEffect(() => {
    async function load() {
      const { data: profiles } = await supabase.from('profiles').select('*').order('created_at', { ascending: false });
      const { data: subs } = await supabase.from('subscriptions').select('*');
      const subMap = new Map((subs ?? []).map((s: Sub) => [s.user_id, s]));
      setRows((profiles ?? []).map((p: Profile) => ({ profile: p, subscription: subMap.get(p.id) ?? null })));
      setLoading(false);
    }
    load();
  }, []);

  if (loading) return <div className="flex h-64 items-center justify-center"><Spinner className="h-8 w-8 text-brand-600" /></div>;

  if (profile?.role !== 'admin') {
    return (
      <div className="mx-auto max-w-md py-20">
        <EmptyState
          icon={<Users className="h-10 w-10" />}
          title="Admin access required"
          description="You don't have permission to view the admin dashboard. Only admin accounts can access this area."
        />
      </div>
    );
  }

  const filtered = rows.filter((r) => {
    const matchesQuery = !query || (r.profile.email?.toLowerCase().includes(query.toLowerCase()) || r.profile.full_name?.toLowerCase().includes(query.toLowerCase()));
    const matchesPlan = planFilter === 'all' || (r.subscription?.plan ?? 'free') === planFilter;
    return matchesQuery && matchesPlan;
  });

  const totalUsers = rows.length;
  const payingUsers = rows.filter((r) => r.subscription?.plan !== 'free' && r.subscription?.status === 'active').length;
  const studentPlan = rows.filter((r) => r.subscription?.plan === 'student').length;
  const premiumPlan = rows.filter((r) => r.subscription?.plan === 'premium').length;
  const mrr = studentPlan * 19 + premiumPlan * 39;

  const stats = [
    { label: 'Total users', value: totalUsers, icon: Users, c: 'bg-blue-50 text-blue-600' },
    { label: 'Paying subscribers', value: payingUsers, icon: TrendingUp, c: 'bg-green-50 text-green-600' },
    { label: 'Monthly revenue', value: `$${mrr}`, icon: DollarSign, c: 'bg-amber-50 text-amber-600' },
    { label: 'Conversion rate', value: `${totalUsers ? Math.round((payingUsers / totalUsers) * 100) : 0}%`, icon: FileText, c: 'bg-purple-50 text-purple-600' },
  ];

  const planBreakdown = [
    { plan: 'Free', count: rows.filter((r) => (r.subscription?.plan ?? 'free') === 'free').length, color: 'bg-slate-400' },
    { plan: 'Student ($19)', count: studentPlan, color: 'bg-brand-500' },
    { plan: 'Premium ($39)', count: premiumPlan, color: 'bg-amber-500' },
  ];

  return (
    <div className="mx-auto max-w-6xl space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-slate-900">Admin Dashboard</h1>
        <p className="mt-1 text-sm text-slate-500">Platform overview, user management, and revenue analytics.</p>
      </div>

      {/* Stats */}
      <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
        {stats.map((s) => (
          <div key={s.label} className="card p-5">
            <div className={`flex h-10 w-10 items-center justify-center rounded-lg ${s.c}`}><s.icon className="h-5 w-5" /></div>
            <p className="mt-3 text-2xl font-bold text-slate-900">{s.value}</p>
            <p className="text-sm text-slate-500">{s.label}</p>
          </div>
        ))}
      </div>

      <div className="grid gap-6 lg:grid-cols-3">
        {/* Revenue chart */}
        <div className="card p-6 lg:col-span-1">
          <h3 className="font-semibold text-slate-900">Plan breakdown</h3>
          <div className="mt-5 space-y-4">
            {planBreakdown.map((p) => {
              const pct = totalUsers ? (p.count / totalUsers) * 100 : 0;
              return (
                <div key={p.plan}>
                  <div className="flex items-center justify-between text-sm">
                    <span className="text-slate-600">{p.plan}</span>
                    <span className="font-medium text-slate-900">{p.count}</span>
                  </div>
                  <div className="mt-1.5 h-2 w-full rounded-full bg-slate-100">
                    <div className={`h-full rounded-full ${p.color}`} style={{ width: `${pct}%` }} />
                  </div>
                </div>
              );
            })}
          </div>
          <div className="mt-6 rounded-lg bg-brand-50 p-4">
            <p className="text-xs text-brand-700">Total MRR</p>
            <p className="mt-1 text-2xl font-bold text-brand-700">${mrr}<span className="text-sm font-normal">/mo</span></p>
            <p className="mt-1 text-xs text-brand-600">Annual run rate: ${(mrr * 12).toLocaleString()}</p>
          </div>
        </div>

        {/* User table */}
        <div className="card lg:col-span-2">
          <div className="flex flex-col gap-3 border-b border-slate-200 p-4 sm:flex-row sm:items-center sm:justify-between">
            <h3 className="font-semibold text-slate-900">User Management</h3>
            <div className="flex gap-2">
              <div className="relative">
                <Search className="absolute left-2.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
                <input className="input py-1.5 pl-8 text-sm" placeholder="Search users…" value={query} onChange={(e) => setQuery(e.target.value)} />
              </div>
              <select className="input py-1.5 text-sm" value={planFilter} onChange={(e) => setPlanFilter(e.target.value)}>
                <option value="all">All plans</option>
                <option value="free">Free</option>
                <option value="student">Student</option>
                <option value="premium">Premium</option>
              </select>
            </div>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead className="bg-slate-50 text-left text-xs uppercase tracking-wide text-slate-500">
                <tr>
                  <th className="px-4 py-3 font-medium">User</th>
                  <th className="px-4 py-3 font-medium">Plan</th>
                  <th className="px-4 py-3 font-medium">Status</th>
                  <th className="px-4 py-3 font-medium">Joined</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {filtered.length === 0 ? (
                  <tr><td colSpan={4} className="px-4 py-10 text-center text-slate-400">No users found.</td></tr>
                ) : filtered.map(({ profile: p, subscription: s }) => (
                  <tr key={p.id} className="hover:bg-slate-50">
                    <td className="px-4 py-3">
                      <div className="flex items-center gap-3">
                        <div className="flex h-8 w-8 items-center justify-center rounded-full bg-brand-100 text-xs font-semibold text-brand-700">
                          {(p.full_name ?? p.email ?? '?')[0]?.toUpperCase()}
                        </div>
                        <div className="min-w-0">
                          <p className="truncate font-medium text-slate-900">{p.full_name ?? p.email}</p>
                          <p className="truncate text-xs text-slate-500">{p.email}</p>
                        </div>
                      </div>
                    </td>
                    <td className="px-4 py-3">
                      <Badge color={s?.plan === 'premium' ? 'amber' : s?.plan === 'student' ? 'brand' : 'slate'}>
                        {PLAN_LABELS[s?.plan ?? 'free']}
                      </Badge>
                    </td>
                    <td className="px-4 py-3">
                      <Badge color={s?.status === 'active' ? 'green' : 'red'}>{s?.status ?? 'active'}</Badge>
                    </td>
                    <td className="px-4 py-3 text-xs text-slate-500">
                      {new Date(p.created_at).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' })}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <div className="border-t border-slate-200 px-4 py-3 text-xs text-slate-500">
            Showing {filtered.length} of {totalUsers} users
          </div>
        </div>
      </div>
    </div>
  );
}

const PLAN_LABELS: Record<string, string> = { free: 'Free', student: 'Student', premium: 'Premium' };
