import { useRef, useState } from 'react';
import api, { apiErrorMessage } from '../../../lib/api';
import { Button, Field, inputClass, Alert, Card } from '../../../components/ui';

const SAMPLE_SCENARIOS = [
  {
    label: 'Prime Salaried (Eligible)',
    badge: 'CIBIL 780',
    tone: 'emerald',
    data: {
      incomeType: 'monthly',
      income: '95000',
      requestedAmount: '400000',
      creditScore: '780',
      existingDebts: '8000',
      employerName: 'Tata Consultancy Services',
      designation: 'Senior Software Engineer',
    },
  },
  {
    label: 'Self-Employed (Good)',
    badge: 'CIBIL 710',
    tone: 'blue',
    data: {
      incomeType: 'annual',
      income: '1200000',
      requestedAmount: '600000',
      creditScore: '710',
      existingDebts: '15000',
      employerName: 'Apex Digital Solutions',
      designation: 'Business Consultant',
    },
  },
  {
    label: 'Entry Level (Partially Eligible)',
    badge: 'CIBIL 610',
    tone: 'amber',
    data: {
      incomeType: 'monthly',
      income: '35000',
      requestedAmount: '300000',
      creditScore: '610',
      existingDebts: '6000',
      employerName: 'Infosys Ltd',
      designation: 'Associate Analyst',
    },
  },
  {
    label: 'High Obligations (Not Eligible)',
    badge: 'CIBIL 510',
    tone: 'rose',
    data: {
      incomeType: 'monthly',
      income: '40000',
      requestedAmount: '500000',
      creditScore: '510',
      existingDebts: '26000',
      employerName: 'Freelance Tech',
      designation: 'Designer',
    },
  },
];

export default function EligibilityStep({ appData, onAdvance }) {
  const existing = appData?.eligibility;

  const [incomeType, setIncomeType] = useState('monthly');
  const [form, setForm] = useState({
    income: existing ? (existing.annual_income ? String(Math.round(existing.annual_income / 12)) : '') : '',
    requestedAmount: existing?.requested_amount ? String(existing.requested_amount) : '',
    creditScore: existing?.credit_score ? String(existing.credit_score) : '',
    existingDebts: existing?.existing_debts !== undefined ? String(existing.existing_debts) : '',
    employerName: existing?.employer_name || '',
    designation: existing?.designation || '',
  });

  const [result, setResult] = useState(
    existing
      ? {
          result: existing.result,
          dtiRatio: existing.dti_ratio,
          maxEligibleAmount: existing.max_eligible_amount,
          reasons: existing.reasons,
        }
      : null
  );

  const [errors, setErrors] = useState({});
  const [touched, setTouched] = useState({});
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const fieldRefs = {
    income: useRef(null),
    requestedAmount: useRef(null),
    creditScore: useRef(null),
    existingDebts: useRef(null),
    employerName: useRef(null),
    designation: useRef(null),
  };

  /* =========================================================
     VALIDATION
  ========================================================= */

  function validateField(name, value = form[name]) {
    let message = '';

    if (name === 'income') {
      if (!value) {
        message = `${incomeType === 'monthly' ? 'Monthly' : 'Annual'} income is required.`;
      } else {
        const incomeNum = Number(value);
        if (!Number.isFinite(incomeNum) || incomeNum <= 0) {
          message = 'Please enter a valid positive income amount.';
        } else if (incomeType === 'monthly' && incomeNum < 10000) {
          message = 'Monthly income must be at least ₹10,000.';
        } else if (incomeType === 'annual' && incomeNum < 120000) {
          message = 'Annual income must be at least ₹1,20,000.';
        } else if (incomeNum > 100000000) {
          message = 'Please enter a valid income amount.';
        }
      }
    }

    if (name === 'requestedAmount') {
      if (!value) {
        message = 'Requested loan amount is required.';
      } else {
        const amount = Number(value);
        if (!Number.isFinite(amount)) {
          message = 'Please enter a valid loan amount.';
        } else if (amount < 10000) {
          message = 'Minimum loan amount is ₹10,000.';
        } else if (amount > 10000000) {
          message = 'Maximum loan amount is ₹1,00,00,000 (1 Crore).';
        }
      }
    }

    if (name === 'creditScore') {
      if (!value) {
        message = 'CIBIL / Credit score is required.';
      } else {
        const score = Number(value);
        if (!Number.isInteger(score)) {
          message = 'Credit score must be a whole integer.';
        } else if (score < 300 || score > 900) {
          message = 'Credit score must be between 300 and 900.';
        }
      }
    }

    if (name === 'existingDebts') {
      if (value !== '') {
        const debts = Number(value);
        if (!Number.isFinite(debts) || debts < 0) {
          message = 'Existing debts cannot be negative.';
        }
      }
    }

    if (name === 'employerName') {
      const cleaned = (value || '').trim();
      if (cleaned && cleaned.length < 2) {
        message = 'Employer name must contain at least 2 characters.';
      } else if (cleaned.length > 100) {
        message = 'Employer name cannot exceed 100 characters.';
      }
    }

    if (name === 'designation') {
      const cleaned = (value || '').trim();
      if (cleaned && cleaned.length < 2) {
        message = 'Designation must contain at least 2 characters.';
      } else if (cleaned.length > 80) {
        message = 'Designation cannot exceed 80 characters.';
      }
    }

    return message;
  }

  function validateAll() {
    const fields = ['income', 'requestedAmount', 'creditScore', 'existingDebts', 'employerName', 'designation'];
    const newErrors = {};

    fields.forEach((f) => {
      const msg = validateField(f);
      if (msg) newErrors[f] = msg;
    });

    setErrors(newErrors);
    setTouched({
      income: true,
      requestedAmount: true,
      creditScore: true,
      existingDebts: true,
      employerName: true,
      designation: true,
    });

    return newErrors;
  }

  function setField(name, value) {
    setForm((prev) => ({ ...prev, [name]: value }));
    setTouched((prev) => ({ ...prev, [name]: true }));
    setError('');
    const msg = validateField(name, value);
    setErrors((prev) => ({ ...prev, [name]: msg }));
    setResult(null);
  }

  function handleBlur(name) {
    setTouched((prev) => ({ ...prev, [name]: true }));
    const msg = validateField(name);
    setErrors((prev) => ({ ...prev, [name]: msg }));
  }

  function handleNumberChange(name, value) {
    const cleaned = value.replace(/\D/g, '').slice(0, 10);
    setField(name, cleaned);
  }

  function handleIncomeTypeSwitch(type) {
    if (type === incomeType) return;
    const currentVal = Number(form.income);
    let converted = '';
    if (currentVal > 0) {
      converted = type === 'annual' ? String(currentVal * 12) : String(Math.round(currentVal / 12));
    }
    setIncomeType(type);
    setForm((prev) => ({ ...prev, income: converted }));
    setErrors((prev) => ({ ...prev, income: '' }));
    setResult(null);
  }

  function applyScenario(scenario) {
    setIncomeType(scenario.data.incomeType);
    setForm({
      income: scenario.data.income,
      requestedAmount: scenario.data.requestedAmount,
      creditScore: scenario.data.creditScore,
      existingDebts: scenario.data.existingDebts,
      employerName: scenario.data.employerName,
      designation: scenario.data.designation,
    });
    setErrors({});
    setTouched({
      income: true,
      requestedAmount: true,
      creditScore: true,
      existingDebts: true,
      employerName: true,
      designation: true,
    });
    setError('');
    setResult(null);
  }

  async function submit(e) {
    e.preventDefault();
    setError('');

    const validationErrors = validateAll();
    if (Object.keys(validationErrors).length > 0) {
      const firstInvalid = Object.keys(validationErrors)[0];
      fieldRefs[firstInvalid]?.current?.focus();
      return;
    }

    setLoading(true);
    setResult(null);

    try {
      const incomeNum = Number(form.income);
      const payload = {
        incomeType,
        annualIncome: incomeType === 'annual' ? incomeNum : incomeNum * 12,
        monthlyIncome: incomeType === 'monthly' ? incomeNum : incomeNum / 12,
        requestedAmount: Number(form.requestedAmount),
        creditScore: Number(form.creditScore),
        existingDebts: form.existingDebts ? Number(form.existingDebts) : 0,
        employerName: form.employerName.trim(),
        designation: form.designation.trim(),
      };

      const { data } = await api.post('/application/eligibility', payload);
      setResult(data);
    } catch (err) {
      setError(apiErrorMessage(err));
    } finally {
      setLoading(false);
    }
  }

  function getFieldClass(name) {
    if (!touched[name]) return inputClass;
    if (errors[name]) return `${inputClass} border-rose-400 focus:border-rose-500 focus:ring-2 focus:ring-rose-100`;
    if (form[name] !== '') return `${inputClass} border-emerald-400 focus:border-emerald-500 focus:ring-2 focus:ring-emerald-100`;
    return inputClass;
  }

  function formatInr(val) {
    if (!val) return '';
    return Number(val).toLocaleString('en-IN');
  }

  const scoreNum = Number(form.creditScore);
  const scoreBand = scoreNum >= 750 ? 'Excellent' : scoreNum >= 650 ? 'Good' : scoreNum >= 550 ? 'Fair' : scoreNum > 0 ? 'Poor' : null;

  return (
    <Card className="p-6 sm:p-8">
      {/* Header */}
      <div className="mb-6">
        <div className="flex items-start justify-between gap-4">
          <div>
            <div className="flex items-center gap-2 mb-2">
              <span className="text-[11px] uppercase tracking-[0.18em] font-bold text-amber-600">Step 4 of 8</span>
              <span className="text-[10px] px-2 py-0.5 rounded-full bg-blue-50 text-blue-700 border border-blue-100 font-semibold">
                Financial Assessment
              </span>
            </div>
            <h2 className="text-2xl sm:text-3xl font-bold text-slate-950">Loan Eligibility Check</h2>
            <p className="text-slate-600 text-sm mt-1 max-w-2xl">
              Enter your income, employment, and credit details to check your real-time eligibility decision and max sanctioned amount.
            </p>
          </div>
          <div className="hidden sm:flex w-11 h-11 rounded-xl bg-slate-100 items-center justify-center text-lg shadow-sm">
            📊
          </div>
        </div>

        {/* Progress Bar */}
        <div className="mt-5 h-1.5 rounded-full bg-slate-100 overflow-hidden">
          <div className="h-full w-[50%] bg-amber-400 rounded-full transition-all duration-500" />
        </div>
      </div>

      {/* Sample Scenario Preset Chips (Technical Notes Requirement) */}
      <div className="mb-6 rounded-2xl border border-amber-200/80 bg-amber-50/40 p-4">
        <div className="flex items-center justify-between gap-2 mb-2.5">
          <p className="text-xs font-bold text-slate-800 flex items-center gap-1.5">
            <span>⚡</span> Quick Test Scenarios (Sample Data)
          </p>
          <span className="text-[10px] text-slate-500">Click to populate sample underwriting profiles</span>
        </div>
        <div className="flex flex-wrap gap-2">
          {SAMPLE_SCENARIOS.map((sc) => (
            <button
              key={sc.label}
              type="button"
              onClick={() => applyScenario(sc)}
              className="inline-flex items-center gap-2 rounded-xl border border-slate-200 bg-white px-3 py-1.5 text-xs font-semibold text-slate-700 shadow-sm hover:border-amber-400 hover:bg-amber-50/50 hover:text-slate-950 transition-all"
            >
              <span>{sc.label}</span>
              <span className={`text-[10px] px-1.5 py-0.2 rounded font-mono font-bold ${
                sc.tone === 'emerald' ? 'bg-emerald-100 text-emerald-800' :
                sc.tone === 'blue' ? 'bg-blue-100 text-blue-800' :
                sc.tone === 'amber' ? 'bg-amber-100 text-amber-800' : 'bg-rose-100 text-rose-800'
              }`}>
                {sc.badge}
              </span>
            </button>
          ))}
        </div>
      </div>

      {error && <Alert>{error}</Alert>}

      <form onSubmit={submit} noValidate className="space-y-6">
        <div className="grid sm:grid-cols-2 gap-x-6 gap-y-1">
          {/* Income with Monthly / Annual Toggle */}
          <div className="sm:col-span-2 bg-slate-50 border border-slate-200 rounded-2xl p-4 sm:p-5 mb-2">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 mb-3">
              <div>
                <label className="text-sm font-bold text-slate-900">Income Details</label>
                <p className="text-xs text-slate-500">Choose whether to enter your income on a monthly or annual basis</p>
              </div>
              {/* Toggle Switch */}
              <div className="inline-flex rounded-xl bg-slate-200/70 p-1">
                <button
                  type="button"
                  onClick={() => handleIncomeTypeSwitch('monthly')}
                  className={`px-3.5 py-1.5 rounded-lg text-xs font-bold transition-all ${
                    incomeType === 'monthly' ? 'bg-white text-slate-950 shadow-sm' : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  Monthly Income
                </button>
                <button
                  type="button"
                  onClick={() => handleIncomeTypeSwitch('annual')}
                  className={`px-3.5 py-1.5 rounded-lg text-xs font-bold transition-all ${
                    incomeType === 'annual' ? 'bg-white text-slate-950 shadow-sm' : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  Annual Income
                </button>
              </div>
            </div>

            <div className="relative">
              <div className="absolute left-3.5 top-1/2 -translate-y-1/2 font-mono font-bold text-slate-400 text-sm">₹</div>
              <input
                ref={fieldRefs.income}
                required
                type="text"
                inputMode="numeric"
                autoComplete="off"
                className={`${getFieldClass('income')} pl-8 pr-10 font-mono text-base font-semibold`}
                value={form.income}
                onChange={(e) => handleNumberChange('income', e.target.value)}
                onBlur={() => handleBlur('income')}
                placeholder={incomeType === 'monthly' ? 'e.g. 75000' : 'e.g. 900000'}
              />
              {touched.income && !errors.income && form.income && (
                <span className="absolute right-3.5 top-1/2 -translate-y-1/2 text-emerald-500 font-bold">✓</span>
              )}
            </div>

            <div className="flex flex-wrap items-center justify-between text-xs text-slate-500 mt-2 px-1">
              {form.income && !errors.income ? (
                <p className="text-slate-700 font-medium">
                  ₹{formatInr(form.income)} {incomeType === 'monthly' ? '/ month' : '/ year'}
                  <span className="text-slate-400 font-normal ml-2">
                    (Equivalent to ₹{incomeType === 'monthly' ? formatInr(Number(form.income) * 12) + ' / year' : formatInr(Math.round(Number(form.income) / 12)) + ' / month'})
                  </span>
                </p>
              ) : (
                <p>Gross regular income before deductions</p>
              )}
              {touched.income && errors.income && <p className="text-rose-600 font-semibold">{errors.income}</p>}
            </div>
          </div>

          {/* Requested Loan Amount */}
          <Field label="Requested Loan Amount (₹)" hint="Sanctioned principal amount you wish to borrow">
            <div className="relative">
              <div className="absolute left-3.5 top-1/2 -translate-y-1/2 font-mono font-bold text-slate-400 text-sm">₹</div>
              <input
                ref={fieldRefs.requestedAmount}
                required
                type="text"
                inputMode="numeric"
                autoComplete="off"
                className={`${getFieldClass('requestedAmount')} pl-8 pr-10 font-mono text-base font-semibold`}
                value={form.requestedAmount}
                onChange={(e) => handleNumberChange('requestedAmount', e.target.value)}
                onBlur={() => handleBlur('requestedAmount')}
                placeholder="500000"
              />
              {touched.requestedAmount && !errors.requestedAmount && form.requestedAmount && (
                <span className="absolute right-3.5 top-1/2 -translate-y-1/2 text-emerald-500 font-bold">✓</span>
              )}
            </div>
            {form.requestedAmount && !errors.requestedAmount && (
              <p className="text-[11px] text-slate-500 mt-1">₹{formatInr(form.requestedAmount)}</p>
            )}
            {touched.requestedAmount && errors.requestedAmount && (
              <p className="text-xs text-rose-600 mt-1 font-semibold">{errors.requestedAmount}</p>
            )}
          </Field>

          {/* CIBIL / Credit Score */}
          <Field label="CIBIL / Credit Score" hint="Standard score range between 300 and 900">
            <div className="relative">
              <input
                ref={fieldRefs.creditScore}
                required
                type="text"
                inputMode="numeric"
                maxLength={3}
                className={`${getFieldClass('creditScore')} font-mono pr-20 text-base font-semibold`}
                value={form.creditScore}
                onChange={(e) => handleNumberChange('creditScore', e.target.value)}
                onBlur={() => handleBlur('creditScore')}
                placeholder="750"
              />
              {scoreBand && (
                <span className={`absolute right-3.5 top-1/2 -translate-y-1/2 text-xs font-bold px-2 py-0.5 rounded-full ${
                  scoreBand === 'Excellent' ? 'bg-emerald-100 text-emerald-800' :
                  scoreBand === 'Good' ? 'bg-blue-100 text-blue-800' :
                  scoreBand === 'Fair' ? 'bg-amber-100 text-amber-800' : 'bg-rose-100 text-rose-800'
                }`}>
                  {scoreBand}
                </span>
              )}
            </div>
            {touched.creditScore && errors.creditScore && (
              <p className="text-xs text-rose-600 mt-1 font-semibold">{errors.creditScore}</p>
            )}
          </Field>

          {/* Existing Debts / Obligations */}
          <Field label="Current Debts or Monthly EMI Obligations (₹)" hint="Existing active loan EMIs & card dues (Enter 0 if none)">
            <div className="relative">
              <div className="absolute left-3.5 top-1/2 -translate-y-1/2 font-mono font-bold text-slate-400 text-sm">₹</div>
              <input
                ref={fieldRefs.existingDebts}
                type="text"
                inputMode="numeric"
                autoComplete="off"
                className={`${getFieldClass('existingDebts')} pl-8 pr-10 font-mono`}
                value={form.existingDebts}
                onChange={(e) => handleNumberChange('existingDebts', e.target.value)}
                onBlur={() => handleBlur('existingDebts')}
                placeholder="0"
              />
              {touched.existingDebts && !errors.existingDebts && form.existingDebts !== '' && (
                <span className="absolute right-3.5 top-1/2 -translate-y-1/2 text-emerald-500 font-bold">✓</span>
              )}
            </div>
            {form.existingDebts && !errors.existingDebts && (
              <p className="text-[11px] text-slate-500 mt-1">₹{formatInr(form.existingDebts)} per month</p>
            )}
            {touched.existingDebts && errors.existingDebts && (
              <p className="text-xs text-rose-600 mt-1 font-semibold">{errors.existingDebts}</p>
            )}
          </Field>

          {/* Employer Name */}
          <Field label="Employer / Business Name" hint="Current organization or business enterprise">
            <input
              ref={fieldRefs.employerName}
              type="text"
              maxLength={100}
              autoComplete="organization"
              className={getFieldClass('employerName')}
              value={form.employerName}
              onChange={(e) => setField('employerName', e.target.value)}
              onBlur={() => handleBlur('employerName')}
              placeholder="e.g. Acme Corp / Self-Employed"
            />
            {touched.employerName && errors.employerName && (
              <p className="text-xs text-rose-600 mt-1 font-semibold">{errors.employerName}</p>
            )}
          </Field>

          {/* Designation */}
          <div className="sm:col-span-2">
            <Field label="Designation / Role" hint="Current position or professional title">
              <input
                ref={fieldRefs.designation}
                type="text"
                maxLength={80}
                autoComplete="organization-title"
                className={getFieldClass('designation')}
                value={form.designation}
                onChange={(e) => setField('designation', e.target.value)}
                onBlur={() => handleBlur('designation')}
                placeholder="e.g. Manager / Software Engineer / Proprietor"
              />
              {touched.designation && errors.designation && (
                <p className="text-xs text-rose-600 mt-1 font-semibold">{errors.designation}</p>
              )}
            </Field>
          </div>
        </div>

        {/* Submit Action */}
        <div className="flex items-center justify-between pt-2 border-t border-slate-200">
          <p className="text-xs text-slate-400">Underwriting decisions are evaluated instantly</p>
          <Button type="submit" variant="gold" disabled={loading} className="min-w-[200px]">
            {loading ? 'Evaluating Eligibility…' : 'Check Eligibility →'}
          </Button>
        </div>
      </form>

      {/* Result Card */}
      {result && (
        <div className={`mt-8 rounded-2xl border p-6 transition-all ${
          result.result === 'Eligible' ? 'bg-emerald-50/70 border-emerald-300 text-emerald-950' :
          result.result === 'Partially Eligible' ? 'bg-amber-50/80 border-amber-300 text-amber-950' :
          'bg-rose-50/80 border-rose-300 text-rose-950'
        }`}>
          <div className="flex items-start justify-between gap-4">
            <div>
              <p className="text-xs uppercase tracking-widest font-mono font-bold opacity-70 mb-1">Underwriting Decision</p>
              <div className="flex items-center gap-3">
                <span className="text-2xl sm:text-3xl font-extrabold">{result.result}</span>
                <span className={`px-3 py-1 rounded-full text-xs font-bold ${
                  result.result === 'Eligible' ? 'bg-emerald-600 text-white' :
                  result.result === 'Partially Eligible' ? 'bg-amber-600 text-white' :
                  'bg-rose-600 text-white'
                }`}>
                  {result.result === 'Eligible' ? 'Approved for Sanction' : result.result === 'Partially Eligible' ? 'Conditional Approval' : 'Decline'}
                </span>
              </div>
            </div>
            <div className="w-12 h-12 rounded-full flex items-center justify-center text-xl font-bold bg-white shadow-sm">
              {result.result === 'Eligible' ? '✓' : result.result === 'Partially Eligible' ? '!' : '✕'}
            </div>
          </div>

          <div className="grid sm:grid-cols-2 gap-4 text-sm font-mono my-5">
            <div className="rounded-xl bg-white/70 p-4 border border-black/5 shadow-sm">
              <span className="text-xs text-slate-500 uppercase tracking-wider font-semibold">Debt-to-Income (DTI) Ratio</span>
              <div className="flex items-baseline gap-2 mt-1">
                <span className="text-2xl font-bold">{result.dtiRatio}%</span>
                <span className="text-xs text-slate-500 font-sans">
                  {result.dtiRatio <= 40 ? '(Optimal <= 40%)' : result.dtiRatio <= 55 ? '(Moderate 40-55%)' : '(High > 55%)'}
                </span>
              </div>
            </div>

            <div className="rounded-xl bg-white/70 p-4 border border-black/5 shadow-sm">
              <span className="text-xs text-slate-500 uppercase tracking-wider font-semibold">Max Eligible Sanction</span>
              <div className="text-2xl font-bold mt-1 text-slate-900">
                ₹{Number(result.maxEligibleAmount).toLocaleString('en-IN')}
              </div>
            </div>
          </div>

          {/* Reasons / Evaluation Factors */}
          <div className="rounded-xl bg-white/60 p-4 border border-black/5 mb-5">
            <p className="text-xs font-bold uppercase tracking-wider text-slate-600 mb-2">Decision Factors & Assessment</p>
            <ul className="text-xs sm:text-sm space-y-1.5 text-slate-700">
              {(typeof result.reasons === 'string' ? JSON.parse(result.reasons) : result.reasons || []).map((r, i) => (
                <li key={i} className="flex items-start gap-2">
                  <span className="text-amber-500 font-bold mt-0.5">•</span>
                  <span>{r}</span>
                </li>
              ))}
            </ul>
          </div>

          {result.result === 'Not Eligible' ? (
            <div className="mt-4 pt-4 border-t border-rose-200/60 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <p className="text-xs text-rose-800">
                You may adjust your requested loan amount or obligations above and re-evaluate.
              </p>
              <Button
                type="button"
                variant="outline"
                onClick={() => {
                  setResult(null);
                  fieldRefs.requestedAmount?.current?.focus();
                }}
              >
                Adjust Parameters
              </Button>
            </div>
          ) : (
            <div className="mt-4 pt-4 border-t border-black/10 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <p className="text-xs text-slate-600">
                Proceed to customize repayment tenure, review the EMI schedule, and examine IRR.
              </p>
              <Button variant="primary" onClick={onAdvance}>
                Continue to EMI Selection →
              </Button>
            </div>
          )}
        </div>
      )}
    </Card>
  );
}