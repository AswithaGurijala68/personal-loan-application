import { Card, StageBadge, Button } from '../../../components/ui';

const STATUS_DETAILS = {
  waiting_review: {
    title: 'Application Under Admin Review',
    badge: 'Under Review',
    tone: 'amber',
    icon: '⏳',
    body: 'Your live selfie and completed loan application have been submitted successfully. Our operations team is currently reviewing your identity verification.',
    subtext: 'No further action is required from you at this time. Decision will update here shortly.',
  },
  approved: {
    title: 'Application Approved & Sanctioned!',
    badge: 'Approved',
    tone: 'emerald',
    icon: '🎉',
    body: 'Congratulations! Your photo verification has been approved by the credit officer. Your loan agreement is finalized.',
    subtext: 'Your sanctioned loan amount is queued for disbursement to your verified bank account.',
  },
  rejected: {
    title: 'Selfie Verification Requires Attention',
    badge: 'Action Required',
    tone: 'rose',
    icon: '⚠️',
    body: 'Your submitted photo verification did not pass administrative review. Please ensure proper lighting and face visibility.',
    subtext: 'Please click below to take a new live selfie and resubmit.',
  },
  disbursed: {
    title: 'Loan Disbursed to Bank Account',
    badge: 'Disbursed',
    tone: 'blue',
    icon: '💰',
    body: 'Great news! The net loan amount has been disbursed to your designated bank account via electronic bank transfer.',
    subtext: 'Your first repayment EMI schedule is now active.',
  },
};

export default function StatusStep({ appData }) {
  const status = appData?.application?.status || 'waiting_review';
  const info = STATUS_DETAILS[status] || STATUS_DETAILS.waiting_review;
  const emi = appData?.emi;
  const bank = appData?.bank;

  return (
    <Card className="p-6 sm:p-10 max-w-2xl mx-auto text-center">
      {/* Status Icon */}
      <div className="w-16 h-16 rounded-3xl mx-auto flex items-center justify-center text-3xl mb-4 bg-slate-100 shadow-inner">
        {info.icon}
      </div>

      <div className="mb-3 flex justify-center">
        <StageBadge status={status} />
      </div>

      <h2 className="text-2xl sm:text-3xl font-bold text-slate-950 mb-2">{info.title}</h2>
      <p className="text-slate-600 text-sm leading-relaxed max-w-lg mx-auto mb-2">{info.body}</p>
      <p className="text-xs text-slate-400 mb-8">{info.subtext}</p>

      {/* Loan & Bank Summary Card */}
      {emi && (
        <div className="rounded-2xl border border-slate-200 bg-slate-50/80 p-5 text-left text-xs font-mono space-y-3 mb-6 shadow-sm">
          <div className="flex items-center justify-between border-b border-slate-200 pb-2.5">
            <span className="font-bold font-sans text-slate-900 text-sm">Loan & Disbursement Details</span>
            <span className="text-[10px] bg-slate-200 px-2 py-0.5 rounded text-slate-700 font-bold">{emi.tenure_months}M Repayment</span>
          </div>
          <div className="flex justify-between">
            <span className="text-slate-500">Sanctioned Principal:</span>
            <span className="font-bold text-slate-900">₹{Number(emi.loan_amount).toLocaleString('en-IN')}</span>
          </div>
          <div className="flex justify-between">
            <span className="text-slate-500">Monthly EMI:</span>
            <span className="font-bold text-amber-600 text-sm">₹{Number(emi.emi).toLocaleString('en-IN')}/mo</span>
          </div>
          <div className="flex justify-between">
            <span className="text-slate-500">Net Disbursement Amount:</span>
            <span className="font-bold text-emerald-600 text-sm">₹{Number(emi.net_disbursement).toLocaleString('en-IN')}</span>
          </div>
          <div className="flex justify-between">
            <span className="text-slate-500">Annualized IRR:</span>
            <span className="font-bold text-slate-800">{emi.irr}% p.a.</span>
          </div>
          {bank && (
            <div className="pt-2 border-t border-slate-200 text-[11px] text-slate-600 flex justify-between">
              <span>Disbursing to: <strong>{bank.bank_name}</strong></span>
              <span>A/C: ****{String(bank.account_number).slice(-4)}</span>
            </div>
          )}
        </div>
      )}

      {/* Admin Demo Hint */}
      <div className="rounded-xl bg-amber-50 border border-amber-200 p-3.5 text-xs text-amber-900 text-left flex items-start gap-2">
        <span>💡</span>
        <div>
          <p className="font-bold">Reviewer / Admin Tip:</p>
          <p className="mt-0.5 text-amber-800">
            Log in to the Admin Dashboard to review the live selfie, take decisions (Approve / Reject), or trigger loan disbursement.
          </p>
        </div>
      </div>
    </Card>
  );
}
