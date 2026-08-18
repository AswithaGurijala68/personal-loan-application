import { useState } from 'react';
import api, { apiErrorMessage } from '../../../lib/api';
import { Button, Alert, Card } from '../../../components/ui';

export default function DeclarationStep({ onAdvance, emi }) {
  const [checked, setChecked] = useState(false);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  async function submit() {
    if (!checked) {
      setError('You must read and tick the declaration checkbox to continue.');
      return;
    }
    setError('');
    setLoading(true);
    try {
      await api.post('/application/declaration', { accepted: true });
      await onAdvance();
    } catch (err) {
      setError(apiErrorMessage(err));
    } finally {
      setLoading(false);
    }
  }

  return (
    <Card className="p-6 sm:p-8 max-w-3xl">
      {/* Header */}
      <div className="mb-6">
        <div className="flex items-start justify-between gap-4">
          <div>
            <div className="flex items-center gap-2 mb-2">
              <span className="text-[11px] uppercase tracking-[0.18em] font-bold text-amber-600">Step 7 of 8</span>
              <span className="text-[10px] px-2 py-0.5 rounded-full bg-blue-50 text-blue-700 border border-blue-100 font-semibold">
                Legal Consent
              </span>
            </div>
            <h2 className="text-2xl sm:text-3xl font-bold text-slate-950">Confirmation of Declaration</h2>
            <p className="text-slate-600 text-sm mt-1 max-w-2xl">
              Please review the terms of declaration and provide your explicit consent before taking your live selfie verification.
            </p>
          </div>
          <div className="hidden sm:flex w-11 h-11 rounded-xl bg-slate-100 items-center justify-center text-lg shadow-sm">
            📜
          </div>
        </div>

        {/* Progress Bar */}
        <div className="mt-5 h-1.5 rounded-full bg-slate-100 overflow-hidden">
          <div className="h-full w-[87.5%] bg-amber-400 rounded-full transition-all duration-500" />
        </div>
      </div>

      {error && <Alert>{error}</Alert>}

      {/* Selected Loan Summary Pill */}
      {emi && (
        <div className="mb-6 rounded-2xl bg-slate-950 text-white p-5 shadow-md">
          <p className="text-[10px] uppercase tracking-[0.18em] text-amber-400 font-bold mb-3">Sanction Terms Summary</p>
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-xs font-mono">
            <div className="bg-white/10 rounded-xl p-3">
              <span className="text-white/50 block text-[10px]">Loan Principal</span>
              <span className="font-bold text-sm text-white">₹{Number(emi.loan_amount).toLocaleString('en-IN')}</span>
            </div>
            <div className="bg-white/10 rounded-xl p-3">
              <span className="text-white/50 block text-[10px]">Repayment Tenure</span>
              <span className="font-bold text-sm text-white">{emi.tenure_months} Months</span>
            </div>
            <div className="bg-white/10 rounded-xl p-3">
              <span className="text-white/50 block text-[10px]">Monthly EMI</span>
              <span className="font-bold text-sm text-amber-400">₹{Number(emi.emi).toLocaleString('en-IN')}</span>
            </div>
            <div className="bg-white/10 rounded-xl p-3">
              <span className="text-white/50 block text-[10px]">Net Disbursement</span>
              <span className="font-bold text-sm text-emerald-400">₹{Number(emi.net_disbursement).toLocaleString('en-IN')}</span>
            </div>
          </div>
        </div>
      )}

      {/* Legal Clauses Box */}
      <div className="rounded-2xl border border-slate-200 bg-slate-50 p-5 text-xs sm:text-sm text-slate-700 leading-relaxed space-y-3 mb-6">
        <p className="font-bold text-slate-900 text-sm mb-1">Customer Undertaking & Authorization:</p>
        <p>
          1. <strong>Accuracy of Information:</strong> I hereby declare that all particulars, KYC identification, financial data, and bank details furnished by me in this online personal loan application are true, accurate, and complete.
        </p>
        <p>
          2. <strong>Bureau & Background Checks:</strong> I expressly authorize EZFINANZ and its lending partners to verify my credit score and history with registered Credit Information Companies (CIBIL, Experian, CRIF High Mark) and validate my identity against government registries.
        </p>
        <p>
          3. <strong>Disbursement Consent:</strong> I agree that upon final photo verification and credit approval, the net loan amount will be electronically transferred via NEFT/IMPS to the designated bank account provided.
        </p>
        <p>
          4. <strong>Legal Consequence:</strong> I understand that submitting false or misleading documents constitutes fraud under applicable laws and may lead to immediate loan rejection or cancellation.
        </p>
      </div>

      {/* Checkbox */}
      <label className="flex items-start gap-3 p-4 rounded-xl border border-amber-300/80 bg-amber-50/50 cursor-pointer mb-6 hover:bg-amber-50 transition-colors">
        <input
          type="checkbox"
          checked={checked}
          onChange={(e) => {
            setChecked(e.target.checked);
            setError('');
          }}
          className="mt-1 w-4 h-4 accent-amber-500 rounded cursor-pointer"
        />
        <span className="text-xs sm:text-sm font-semibold text-slate-800">
          I have read, understood, and agreed to the above terms of declaration and give my free consent for credit evaluation and loan processing.
        </span>
      </label>

      {/* Submit Button */}
      <div className="flex justify-end pt-2">
        <Button variant="gold" disabled={!checked || loading} onClick={submit} className="min-w-[220px]">
          {loading ? 'Submitting Consent…' : 'Accept & Proceed to Selfie Verification →'}
        </Button>
      </div>
    </Card>
  );
}
