import { useCallback, useEffect, useState } from 'react';
import { useParams, Link } from 'react-router-dom';
import api, { apiErrorMessage } from '../../lib/api';
import { Button, Alert, Card, StageBadge } from '../../components/ui';

export default function AdminApplicationDetail() {
  const { id } = useParams();
  const [data, setData] = useState(null); const [loading, setLoading] = useState(true); const [error, setError] = useState('');
  const [actionLoading, setActionLoading] = useState(false); const [rejectReason, setRejectReason] = useState(''); const [showReject, setShowReject] = useState(false);

  const load = useCallback(async () => { try { const { data } = await api.get(`/admin/applications/${id}`); setData(data); } catch (err) { setError(apiErrorMessage(err)); } finally { setLoading(false); } }, [id]);
  useEffect(() => { load(); }, [load]);

  async function action(fn) { setActionLoading(true); setError(''); try { await fn(); await load(); } catch (err) { setError(apiErrorMessage(err)); } finally { setActionLoading(false); } }
  const approve = () => action(() => api.post(`/admin/applications/${id}/selfie/approve`));
  const reject = () => action(() => api.post(`/admin/applications/${id}/selfie/reject`, { reason: rejectReason })).then(() => setShowReject(false));
  const disburse = () => action(() => api.post(`/admin/applications/${id}/disburse`));

  if (loading) return <div className="max-w-7xl mx-auto px-6 py-20 text-center text-slate-400">Loading application…</div>;
  if (!data) return null;
  const { application, kyc, eligibility, emi, bank, declaration, selfie } = data;
  const name = kyc?.full_name || application.email || application.phone || 'Applicant';
  const authToken = localStorage.getItem('ezfinanz_token');
  const selfieImageUrl = selfie ? `${api.defaults.baseURL}/admin/applications/${id}/selfie-image${authToken ? `?token=${encodeURIComponent(authToken)}` : ''}` : '';

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-7 sm:py-10">
      <Link to="/admin" className="inline-flex items-center gap-2 text-sm font-semibold text-slate-500 hover:text-slate-950 mb-5">← Back to applications</Link>
      <div className="rounded-2xl bg-slate-950 text-white p-6 sm:p-8 mb-7 shadow-xl">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-6">
          <div><p className="text-[10px] uppercase tracking-[0.18em] text-blue-400 font-bold mb-2">Application review</p><h1 className="text-3xl font-bold">{name}</h1><p className="text-sm text-white/50 mt-1">{application.email} {application.phone && `· ${application.phone}`}</p></div>
          <div className="flex items-center gap-5"><div className="text-right hidden sm:block"><p className="text-[10px] uppercase tracking-wider text-white/30">Application ID</p><p className="font-mono text-xs text-white/60">EZF-{application.id}</p></div><StageBadge status={application.status} /></div>
        </div>
      </div>

      <Alert>{error}</Alert>

      <div className="grid lg:grid-cols-[1fr_360px] gap-6 items-start">
        <div className="space-y-5">
          <Section number="01" title="Verification" subtitle="Identity and account verification status"><div className="grid sm:grid-cols-3 gap-3"><Mini label="Email" value={application.email_verified ? 'Verified' : 'Pending'} good={application.email_verified} /><Mini label="Phone" value={application.phone_verified ? 'Verified' : 'Pending'} good={application.phone_verified} /><Mini label="Sign-in" value={application.oauth_provider ? `Google` : 'Email / Password'} /></div></Section>
          <Section number="02" title="KYC details" subtitle="Customer identity and address information">{kyc ? <div className="grid sm:grid-cols-2 gap-x-8 gap-y-4"><Row label="Full name" value={kyc.full_name}/><Row label="Date of birth" value={kyc.dob || '—'}/><Row label="Gender" value={kyc.gender || '—'}/><Row label="ID" value={`${kyc.id_type} · ${kyc.id_number}`}/><Row label="Address" value={kyc.address} wide/></div> : <Empty/>}</Section>
          <Section number="03" title="Eligibility" subtitle="Financial profile and automated decision">{eligibility ? <div className="grid sm:grid-cols-2 gap-x-8 gap-y-4"><Row label="Annual income" value={`₹${Number(eligibility.annual_income).toLocaleString('en-IN')}`}/><Row label="Requested amount" value={`₹${Number(eligibility.requested_amount).toLocaleString('en-IN')}`}/><Row label="Credit score" value={eligibility.credit_score}/><Row label="DTI ratio" value={`${eligibility.dti_ratio}%`}/><Row label="Decision" value={eligibility.result}/><Row label="Max eligible amount" value={eligibility.max_eligible_amount ? `₹${Number(eligibility.max_eligible_amount).toLocaleString('en-IN')}` : '—'}/></div> : <Empty/>}</Section>
          <Section number="04" title="Loan terms" subtitle="Selected EMI and repayment economics">{emi ? <div className="grid sm:grid-cols-2 gap-x-8 gap-y-4"><Row label="Loan amount" value={`₹${Number(emi.loan_amount).toLocaleString('en-IN')}`}/><Row label="Tenure" value={`${emi.tenure_months} months`}/><Row label="Interest rate" value={`${emi.annual_interest_rate}% p.a.`}/><Row label="Monthly EMI" value={`₹${Number(emi.emi).toLocaleString('en-IN')}`} strong/><Row label="Total repayment" value={`₹${Number(emi.total_repayment).toLocaleString('en-IN')}`}/><Row label="Net disbursement" value={`₹${Number(emi.net_disbursement).toLocaleString('en-IN')}`}/><Row label="IRR" value={`${emi.irr}%`}/></div> : <Empty/>}</Section>
          <Section number="05" title="Bank account" subtitle="Registered account for disbursement">{bank ? <div className="grid sm:grid-cols-2 gap-x-8 gap-y-4"><Row label="Account holder" value={bank.account_holder_name}/><Row label="Bank" value={bank.bank_name}/><Row label="Account number" value={bank.account_number}/><Row label="IFSC" value={bank.ifsc_code}/></div> : <Empty/>}</Section>
          <Section number="06" title="Declaration" subtitle="Customer consent and confirmation">{declaration?.accepted ? <Mini label="Accepted on" value={new Date(declaration.accepted_at).toLocaleString()} good/> : <Empty/>}</Section>
        </div>

        <div className="lg:sticky lg:top-[96px] space-y-5">
          <Card className="p-5 sm:p-6"><div className="flex items-center justify-between mb-4"><div><p className="text-[10px] uppercase tracking-wider text-blue-700 font-bold">Final verification</p><h2 className="text-xl font-bold mt-1">Selfie review</h2></div>{selfie && <StampBadge status={selfie.review_status}/>}</div>
            {selfie ? <><div className="rounded-2xl overflow-hidden bg-slate-100 border border-slate-200 aspect-square mb-4"><img src={selfieImageUrl} alt="Applicant selfie" className="w-full h-full object-cover"/></div><p className="text-xs text-slate-400 mb-4">Submitted {new Date(selfie.submitted_at).toLocaleString()}</p>
              {selfie.review_reason && <Alert type="info">Review note: {selfie.review_reason}</Alert>}
              {selfie.review_status === 'pending' && <div className="grid grid-cols-2 gap-2"><Button variant="gold" onClick={approve} disabled={actionLoading}>Approve photo</Button><Button variant="danger" onClick={() => setShowReject(!showReject)} disabled={actionLoading}>Reject</Button></div>}
              {showReject && <div className="mt-3 space-y-2"><input className="w-full rounded-xl border border-slate-200 px-3 py-2.5 text-sm" placeholder="Reason (optional)" value={rejectReason} onChange={e => setRejectReason(e.target.value)}/><Button variant="danger" className="w-full" onClick={reject} disabled={actionLoading}>Confirm rejection</Button></div>}
              {selfie.review_status === 'approved' && application.status === 'approved' && <Button variant="primary" className="w-full mt-3" onClick={disburse} disabled={actionLoading}>Confirm disbursement →</Button>}
            </> : <div className="rounded-2xl bg-slate-50 border border-dashed border-slate-300 p-8 text-center text-sm text-slate-400">No selfie has been submitted yet.</div>}
          </Card>
          <Card className="p-5"><p className="text-xs font-bold uppercase tracking-wider text-slate-400 mb-4">Review checklist</p><Checklist label="Identity verified" done={!!application.email_verified && !!application.phone_verified}/><Checklist label="KYC completed" done={!!kyc}/><Checklist label="Eligibility assessed" done={!!eligibility}/><Checklist label="Loan terms selected" done={!!emi}/><Checklist label="Bank account added" done={!!bank}/><Checklist label="Declaration accepted" done={!!declaration?.accepted}/><Checklist label="Selfie reviewed" done={selfie?.review_status === 'approved'}/></Card>
        </div>
      </div>
    </div>
  );
}

function Section({ number, title, subtitle, children }) { return <Card className="p-5 sm:p-6"><div className="flex items-start gap-4 mb-5"><span className="w-8 h-8 rounded-lg bg-slate-100 text-slate-600 flex items-center justify-center text-xs font-bold">{number}</span><div><h2 className="font-bold text-slate-950">{title}</h2><p className="text-xs text-slate-400 mt-0.5">{subtitle}</p></div></div>{children}</Card>; }
function Row({ label, value, wide, strong }) { return <div className={`${wide ? 'sm:col-span-2' : ''} flex justify-between gap-5 border-b border-slate-100 pb-3`}><span className="text-sm text-slate-400">{label}</span><span className={`text-sm text-right ${strong ? 'font-bold text-slate-950' : 'font-semibold text-slate-700'}`}>{value}</span></div>; }
function Mini({ label, value, good }) { return <div className={`rounded-xl border p-4 ${good ? 'bg-emerald-50/70 border-emerald-100' : 'bg-slate-50 border-slate-100'}`}><p className="text-[10px] uppercase tracking-wider text-slate-400">{label}</p><p className={`text-sm font-bold mt-1 ${good ? 'text-emerald-700' : 'text-slate-700'}`}>{good ? '✓ ' : ''}{value}</p></div>; }
function Checklist({ label, done }) { return <div className="flex items-center justify-between py-2.5 border-b border-slate-100 last:border-0"><span className="text-sm text-slate-600">{label}</span><span className={`w-5 h-5 rounded-full flex items-center justify-center text-[10px] font-bold ${done ? 'bg-emerald-100 text-emerald-700' : 'bg-slate-100 text-slate-300'}`}>{done ? '✓' : '•'}</span></div>; }
function Empty() { return <p className="text-sm text-slate-400 italic">Not completed yet</p>; }
function StampBadge({ status }) { const map = { pending: ['PENDING REVIEW','border-amber-300 bg-amber-50 text-amber-800'], approved: ['APPROVED','border-emerald-300 bg-emerald-50 text-emerald-800'], rejected: ['REJECTED','border-rose-300 bg-rose-50 text-rose-800'] }; const s = map[status] || map.pending; return <span className={`inline-flex items-center border rounded-md px-2.5 py-0.5 font-mono text-[11px] font-bold tracking-wider ${s[1]}`}>{s[0]}</span>; }
