import { useEffect, useState } from 'react';
import api, { apiErrorMessage } from '../../../lib/api';
import { Button, Alert, Card } from '../../../components/ui';

const TENURES = [
  { months: 6, rate: 12.0 },
  { months: 12, rate: 13.5 },
  { months: 18, rate: 14.5 },
  { months: 24, rate: 15.5 },
  { months: 36, rate: 16.5 },
];

function inr(n) {
  return '₹' + Number(n || 0).toLocaleString('en-IN', { maximumFractionDigits: 2 });
}

export default function EmiStep({ onAdvance, eligibility }) {
  const maxSanction = eligibility?.max_eligible_amount || eligibility?.requested_amount || 500000;
  const initialAmount = Math.min(Number(maxSanction), Number(eligibility?.requested_amount || 300000));

  const [amount, setAmount] = useState(initialAmount > 0 ? initialAmount : 300000);
  const [tenure, setTenure] = useState(24);
  const [terms, setTerms] = useState(null);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const [confirming, setConfirming] = useState(false);
  const [showSchedule, setShowSchedule] = useState(false);
  const [showFormula, setShowFormula] = useState(false);

  useEffect(() => {
    const t = setTimeout(async () => {
      if (!amount || amount < 10000) return;
      setLoading(true);
      try {
        const { data } = await api.post('/application/emi/preview', {
          loanAmount: amount,
          tenureMonths: tenure,
        });
        setTerms(data);
        setError('');
      } catch (err) {
        setError(apiErrorMessage(err));
      } finally {
        setLoading(false);
      }
    }, 200);
    return () => clearTimeout(t);
  }, [amount, tenure]);

  async function confirm() {
    setConfirming(true);
    setError('');
    try {
      await api.post('/application/emi/select', {
        loanAmount: amount,
        tenureMonths: tenure,
      });
      await onAdvance();
    } catch (err) {
      setError(apiErrorMessage(err));
    } finally {
      setConfirming(false);
    }
  }

  const quickPresets = [
    50000,
    100000,
    200000,
    300000,
    500000,
    ...(maxSanction && !([50000, 100000, 200000, 300000, 500000].includes(maxSanction)) ? [maxSanction] : []),
  ].filter((p) => p <= Math.max(maxSanction, 10000000));

  return (
    <Card className="p-6 sm:p-8">
      {/* Header */}
      <div className="mb-6">
        <div className="flex items-start justify-between gap-4">
          <div>
            <div className="flex items-center gap-2 mb-2">
              <span className="text-[11px] uppercase tracking-[0.18em] font-bold text-amber-600">Step 5 of 8</span>
              <span className="text-[10px] px-2 py-0.5 rounded-full bg-emerald-50 text-emerald-700 border border-emerald-100 font-semibold">
                Loan Terms & Calculator
              </span>
            </div>
            <h2 className="text-2xl sm:text-3xl font-bold text-slate-950">EMI & Repayment Selection</h2>
            <p className="text-slate-600 text-sm mt-1 max-w-2xl">
              Choose your sanctioned loan amount and preferred repayment tenure. All charges, EMI, and applicable IRR update instantly in real time.
            </p>
          </div>
          <div className="hidden sm:flex w-11 h-11 rounded-xl bg-slate-100 items-center justify-center text-lg shadow-sm">
            🧮
          </div>
        </div>

        {/* Progress Bar */}
        <div className="mt-5 h-1.5 rounded-full bg-slate-100 overflow-hidden">
          <div className="h-full w-[62.5%] bg-amber-400 rounded-full transition-all duration-500" />
        </div>
      </div>

      {error && <Alert>{error}</Alert>}

      <div className="grid lg:grid-cols-2 gap-8 items-start">
        {/* Left Column: Interactive Controls */}
        <div className="space-y-6">
          {/* Loan Amount Control */}
          <div className="rounded-2xl border border-slate-200 bg-slate-50/70 p-5">
            <div className="flex items-center justify-between gap-2 mb-2">
              <label className="text-sm font-bold text-slate-900">Select Loan Amount</label>
              {maxSanction > 0 && (
                <span className="text-xs text-slate-500 font-medium">
                  Max Eligible: <strong className="text-slate-800">₹{Number(maxSanction).toLocaleString('en-IN')}</strong>
                </span>
              )}
            </div>

            <div className="flex items-center gap-2 bg-white border border-slate-200 rounded-xl px-4 py-3 shadow-inner my-3">
              <span className="font-mono text-xl font-bold text-amber-500">₹</span>
              <input
                type="number"
                min={10000}
                max={Math.max(maxSanction, 2000000)}
                step={5000}
                className="w-full text-2xl font-mono font-extrabold bg-transparent text-slate-900 outline-none"
                value={amount}
                onChange={(e) => {
                  const val = Number(e.target.value);
                  setAmount(val);
                }}
              />
            </div>

            {/* Slider */}
            <input
              type="range"
              min={10000}
              max={Math.max(maxSanction, 1000000)}
              step={5000}
              value={amount}
              onChange={(e) => setAmount(Number(e.target.value))}
              className="w-full accent-amber-500 cursor-pointer h-2 bg-slate-200 rounded-lg appearance-none"
            />

            <div className="flex justify-between text-[11px] text-slate-400 font-mono mt-1">
              <span>₹10,000</span>
              <span>₹{Number(Math.max(maxSanction, 1000000)).toLocaleString('en-IN')}</span>
            </div>

            {/* Quick Amount Chips */}
            <div className="flex flex-wrap gap-1.5 mt-4 pt-3 border-t border-slate-200/60">
              <span className="text-[11px] text-slate-500 self-center mr-1">Quick Select:</span>
              {quickPresets.map((p) => (
                <button
                  key={p}
                  type="button"
                  onClick={() => setAmount(p)}
                  className={`px-2.5 py-1 rounded-lg text-xs font-mono font-semibold transition-all ${
                    amount === p
                      ? 'bg-slate-900 text-amber-400 shadow-sm'
                      : 'bg-white border border-slate-200 text-slate-700 hover:border-amber-400'
                  }`}
                >
                  ₹{Number(p).toLocaleString('en-IN')}
                </button>
              ))}
            </div>
          </div>

          {/* Tenure Selection */}
          <div className="rounded-2xl border border-slate-200 bg-slate-50/70 p-5">
            <div className="flex items-center justify-between mb-3">
              <label className="text-sm font-bold text-slate-900">Repayment Tenure</label>
              <span className="text-xs text-slate-500">Shorter tenure = Lower overall interest</span>
            </div>

            <div className="grid grid-cols-5 gap-2">
              {TENURES.map((t) => {
                const isSelected = tenure === t.months;
                return (
                  <button
                    key={t.months}
                    type="button"
                    onClick={() => setTenure(t.months)}
                    className={`flex flex-col items-center justify-center p-3 rounded-xl border text-center transition-all ${
                      isSelected
                        ? 'bg-slate-950 border-slate-950 text-white shadow-md'
                        : 'bg-white border-slate-200 text-slate-700 hover:border-amber-400'
                    }`}
                  >
                    <span className="font-mono text-base font-bold">{t.months}m</span>
                    <span className={`text-[10px] font-semibold mt-0.5 ${isSelected ? 'text-amber-400' : 'text-slate-400'}`}>
                      {t.rate}%
                    </span>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Toggle buttons for Schedule & Formulas */}
          <div className="flex flex-wrap gap-2">
            <Button
              type="button"
              variant="outline"
              onClick={() => setShowSchedule(!showSchedule)}
              className="text-xs py-2 px-3.5"
            >
              📅 {showSchedule ? 'Hide Amortization Schedule' : 'View Amortization Schedule'}
            </Button>
            <Button
              type="button"
              variant="ghost"
              onClick={() => setShowFormula(!showFormula)}
              className="text-xs py-2 px-3.5"
            >
              📐 Calculation Formulas
            </Button>
          </div>
        </div>

        {/* Right Column: Loan Terms Economics (Receipt View) */}
        <div className="rounded-2xl border border-slate-200 bg-slate-950 text-white p-6 shadow-xl relative overflow-hidden">
          <div className="flex items-center justify-between border-b border-white/10 pb-4 mb-4">
            <div>
              <p className="text-[10px] uppercase tracking-[0.18em] text-amber-400 font-bold">Loan Terms Summary</p>
              <h3 className="text-lg font-bold text-white mt-0.5">Sanction & Repayment Schedule</h3>
            </div>
            <span className="text-xs bg-white/10 px-2.5 py-1 rounded-full font-mono text-white/80">
              {tenure} Months Plan
            </span>
          </div>

          {!terms ? (
            <div className="py-12 text-center text-white/40">
              {loading ? 'Calculating dynamic loan terms…' : 'Enter amount to calculate'}
            </div>
          ) : (
            <div className="space-y-4">
              {/* Highlight EMI Banner */}
              <div className="rounded-xl bg-gradient-to-r from-amber-500/20 via-amber-400/10 to-transparent border border-amber-400/30 p-4">
                <p className="text-xs uppercase tracking-wider text-amber-300 font-bold">Estimated Monthly EMI</p>
                <div className="flex items-baseline gap-2 mt-1">
                  <span className="font-mono text-3xl sm:text-4xl font-black text-amber-400">{inr(terms.emi)}</span>
                  <span className="text-xs text-white/60">/ month</span>
                </div>
              </div>

              {/* Economic Breakdown */}
              <div className="space-y-2.5 text-xs sm:text-sm font-mono pt-1">
                <ReceiptRow label="Sanctioned Loan Amount" value={inr(terms.loanAmount)} />
                <ReceiptRow label="Annual Interest Rate" value={`${terms.annualInterestRate}% p.a.`} />
                <ReceiptRow label="Processing Fee (2%)" value={inr(terms.processingFee)} />
                <ReceiptRow label="GST on Processing Fee (18%)" value={inr(terms.gstOnFee)} />
                <ReceiptRow label="Documentation & Stamp Charges" value={inr(terms.otherCharges)} />
                <div className="border-t border-dashed border-white/15 my-2" />
                <ReceiptRow label="Total Upfront Deductions" value={inr(terms.totalCharges)} bold textRed />
                <ReceiptRow label="Net Amount to Bank Account" value={inr(terms.netDisbursement)} bold textGreen />
                <div className="border-t border-dashed border-white/15 my-2" />
                <ReceiptRow label="Total Interest Payable" value={inr(terms.totalInterest)} />
                <ReceiptRow label="Total Repayment (EMI × Tenure)" value={inr(terms.totalRepayment)} bold />
                <div className="border-t border-dashed border-white/15 my-2" />
                <ReceiptRow label="Annualized Effective Rate (IRR)" value={`${terms.irr}% p.a.`} highlight />
              </div>

              <Button
                variant="gold"
                className="w-full mt-6 py-3.5 font-bold text-sm"
                onClick={confirm}
                disabled={!terms || confirming}
              >
                {confirming ? 'Confirming Plan…' : `Confirm ${tenure}-Month Plan & Continue →`}
              </Button>
            </div>
          )}
        </div>
      </div>

      {/* Formula Transparency Modal / Panel */}
      {showFormula && (
        <div className="mt-8 rounded-2xl border border-slate-200 bg-slate-50 p-5 text-xs text-slate-700 space-y-3">
          <p className="font-bold text-sm text-slate-900">Mathematical Calculation Formulas</p>
          <div className="grid sm:grid-cols-2 gap-4">
            <div className="rounded-xl bg-white p-3 border border-slate-200">
              <p className="font-bold text-slate-800 mb-1">1. Reducing Balance EMI Formula</p>
              <p className="font-mono text-slate-600">EMI = [P × r × (1 + r)ⁿ] / [(1 + r)ⁿ - 1]</p>
              <p className="text-[11px] text-slate-500 mt-1">
                Where P = Principal ({inr(amount)}), r = Monthly rate ({((terms?.annualInterestRate || 15.5) / 12).toFixed(3)}%), n = {tenure} months.
              </p>
            </div>
            <div className="rounded-xl bg-white p-3 border border-slate-200">
              <p className="font-bold text-slate-800 mb-1">2. Internal Rate of Return (IRR)</p>
              <p className="font-mono text-slate-600">NPV = -Disbursement + Σ [EMI / (1 + IRR)ᵗ] = 0</p>
              <p className="text-[11px] text-slate-500 mt-1">
                Solved via Newton-Raphson iteration on true cash flows, reflecting fees deducted upfront.
              </p>
            </div>
          </div>
        </div>
      )}

      {/* Amortization Schedule Table */}
      {showSchedule && terms?.schedule && (
        <div className="mt-8 rounded-2xl border border-slate-200 overflow-hidden shadow-sm">
          <div className="bg-slate-100 p-4 border-b border-slate-200 flex items-center justify-between">
            <h4 className="font-bold text-sm text-slate-900">Monthly Amortization Schedule ({tenure} Months)</h4>
            <span className="text-xs text-slate-500">Principal vs. Interest Breakdown</span>
          </div>
          <div className="overflow-x-auto max-h-72">
            <table className="w-full text-xs font-mono">
              <thead className="bg-slate-50 border-b border-slate-200 text-slate-600 text-left sticky top-0">
                <tr>
                  <th className="px-4 py-2.5">Month</th>
                  <th className="px-4 py-2.5">Monthly EMI</th>
                  <th className="px-4 py-2.5">Principal Paid</th>
                  <th className="px-4 py-2.5">Interest Paid</th>
                  <th className="px-4 py-2.5">Remaining Principal</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 bg-white">
                {terms.schedule.map((row) => (
                  <tr key={row.month} className="hover:bg-slate-50/80">
                    <td className="px-4 py-2 font-bold text-slate-800">Month {row.month}</td>
                    <td className="px-4 py-2 font-semibold text-slate-900">{inr(row.emi)}</td>
                    <td className="px-4 py-2 text-emerald-700 font-semibold">{inr(row.principalPaid)}</td>
                    <td className="px-4 py-2 text-rose-700">{inr(row.interestPaid)}</td>
                    <td className="px-4 py-2 text-slate-600">{inr(row.remainingBalance)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </Card>
  );
}

function ReceiptRow({ label, value, bold, textGreen, textRed, highlight }) {
  return (
    <div className="flex items-center justify-between gap-4">
      <span className={highlight ? 'text-amber-400 font-bold' : 'text-white/60'}>{label}</span>
      <span
        className={`${bold ? 'font-bold' : ''} ${textGreen ? 'text-emerald-400' : ''} ${
          textRed ? 'text-rose-400' : ''
        } ${highlight ? 'text-amber-400 font-black text-base' : 'text-white'}`}
      >
        {value}
      </span>
    </div>
  );
}
