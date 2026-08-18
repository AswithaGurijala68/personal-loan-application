import { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import api from '../../lib/api';
import { Card, StageBadge } from '../../components/ui';

const STAGE_LABELS = { verification: 'Verification', kyc: 'KYC', eligibility: 'Eligibility', emi: 'Loan terms', bank: 'Bank account', declaration: 'Declaration', selfie: 'Selfie pending', review: 'Selfie pending', disbursed: 'Disbursed' };

export default function AdminDashboard() {
  const [apps, setApps] = useState([]);
  const [loading, setLoading] = useState(true);
  const [query, setQuery] = useState('');
  const [filter, setFilter] = useState('all');

  useEffect(() => {
    api.get('/admin/applications').then(({ data }) => { setApps(data.applications); setLoading(false); }).catch(() => setLoading(false));
  }, []);

  const stats = useMemo(() => ({
    total: apps.length,
    pending: apps.filter(a => a.status === 'waiting_review').length,
    approved: apps.filter(a => a.status === 'approved').length,
    disbursed: apps.filter(a => a.status === 'disbursed').length,
  }), [apps]);

  const visible = apps.filter(a => {
    const q = query.toLowerCase();
    const matchesSearch = !q || `${a.applicantName || ''} ${a.email || ''} ${a.phone || ''}`.toLowerCase().includes(q);
    const matchesFilter = filter === 'all' || a.status === filter;
    return matchesSearch && matchesFilter;
  });

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-7 sm:py-10">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-7">
        <div><p className="text-[11px] uppercase tracking-[0.18em] font-bold text-amber-600 mb-1.5">Operations console</p><h1 className="text-3xl font-bold text-slate-950">Loan applications</h1><p className="text-sm text-slate-500 mt-1">Review, verify and manage customer applications.</p></div>
        <div className="flex items-center gap-2 text-xs text-slate-400"><span className="w-2 h-2 rounded-full bg-emerald-500" /> Live application queue</div>
      </div>

      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 mb-7">
        <Stat label="Total applications" value={stats.total} hint="All records" />
        <Stat label="Pending review" value={stats.pending} hint="Needs attention" tone="amber" />
        <Stat label="Approved" value={stats.approved} hint="Ready for next step" tone="green" />
        <Stat label="Disbursed" value={stats.disbursed} hint="Completed" tone="blue" />
      </div>

      <Card className="overflow-hidden">
        <div className="p-4 sm:p-5 border-b border-slate-200 flex flex-col md:flex-row gap-3 md:items-center md:justify-between">
          <div><h2 className="font-bold text-slate-950">Application queue</h2><p className="text-xs text-slate-400 mt-0.5">Most recently updated first</p></div>
          <div className="flex flex-col sm:flex-row gap-2">
            <input value={query} onChange={e => setQuery(e.target.value)} placeholder="Search applicant…" className="w-full sm:w-56 rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2.5 text-sm focus:outline-none focus:ring-4 focus:ring-amber-100 focus:border-amber-400" />
            <select value={filter} onChange={e => setFilter(e.target.value)} className="rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 text-sm font-medium focus:outline-none focus:ring-4 focus:ring-amber-100"><option value="all">All statuses</option><option value="waiting_review">Pending review</option><option value="approved">Approved</option><option value="disbursed">Disbursed</option><option value="rejected">Rejected</option></select>
          </div>
        </div>

        {loading ? <p className="p-12 text-center text-slate-400 text-sm">Loading application queue…</p> : visible.length === 0 ? <p className="p-12 text-center text-slate-400 text-sm">No matching applications found.</p> : (
          <div className="overflow-x-auto"><table className="w-full text-sm min-w-[850px]"><thead><tr className="bg-slate-50/80 border-b border-slate-200 text-left text-[11px] uppercase tracking-wider text-slate-400"><th className="px-5 py-3.5">Applicant</th><th className="px-5 py-3.5">Loan amount</th><th className="px-5 py-3.5">Tenure</th><th className="px-5 py-3.5">Stage</th><th className="px-5 py-3.5">Status</th><th className="px-5 py-3.5">Submitted</th><th className="px-5 py-3.5" /></tr></thead><tbody>
            {visible.map(a => <tr key={a.id} className="border-b border-slate-100 last:border-0 hover:bg-slate-50/70 transition-colors">
              <td className="px-5 py-4"><p className="font-semibold text-slate-800">{a.applicantName}</p><p className="text-xs text-slate-400 mt-0.5">{a.email || a.phone}</p></td>
              <td className="px-5 py-4 font-semibold tabular text-slate-800">{a.loanAmountRequested ? `₹${Number(a.loanAmountRequested).toLocaleString('en-IN')}` : '—'}</td>
              <td className="px-5 py-4 text-slate-600">{a.tenure ? `${a.tenure} months` : '—'}</td>
              <td className="px-5 py-4 text-slate-600">{STAGE_LABELS[a.stage] || a.stage}</td>
              <td className="px-5 py-4"><StageBadge status={a.status} /></td>
              <td className="px-5 py-4 text-xs text-slate-500 font-mono">
                <p>{new Date(a.submittedAt).toLocaleDateString()}</p>
                <p className="text-[10px] text-slate-400">{new Date(a.submittedAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}</p>
              </td>
              <td className="px-5 py-4 text-right"><Link to={`/admin/applications/${a.id}`} className="inline-flex items-center rounded-lg bg-slate-950 px-3.5 py-2 text-xs font-bold text-white hover:bg-slate-800 transition-colors shadow-sm">Review Journey →</Link></td>
            </tr>)}

          </tbody></table></div>
        )}
      </Card>
    </div>
  );
}

function Stat({ label, value, hint, tone = 'slate' }) {
  const dot = { slate: 'bg-slate-900', amber: 'bg-amber-400', green: 'bg-emerald-500', blue: 'bg-blue-500' }[tone];
  return <Card className="p-5"><div className="flex items-center justify-between"><p className="text-xs font-semibold text-slate-500">{label}</p><span className={`w-2 h-2 rounded-full ${dot}`} /></div><p className="text-3xl font-display font-bold text-slate-950 mt-3">{value}</p><p className="text-[11px] text-slate-400 mt-1">{hint}</p></Card>;
}
