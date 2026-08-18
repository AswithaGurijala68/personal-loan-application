import { useRef, useState } from 'react';
import api, { apiErrorMessage } from '../../../lib/api';
import { Button, Field, inputClass, Alert, Card } from '../../../components/ui';

const SAMPLE_BANKS = [
  { holder: 'Rahul Sharma', acc: '50100234567890', ifsc: 'HDFC0001234', bank: 'HDFC Bank' },
  { holder: 'Rahul Sharma', acc: '32001987654321', ifsc: 'SBIN0000456', bank: 'State Bank of India' },
  { holder: 'Rahul Sharma', acc: '00110500123456', ifsc: 'ICIC0000011', bank: 'ICICI Bank' },
];

export default function BankStep({ onAdvance }) {
  const [form, setForm] = useState({
    accountHolderName: '',
    accountNumber: '',
    confirmAccountNumber: '',
    ifscCode: '',
    bankName: '',
  });

  const [errors, setErrors] = useState({});
  const [touched, setTouched] = useState({});
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const fieldRefs = {
    accountHolderName: useRef(null),
    accountNumber: useRef(null),
    confirmAccountNumber: useRef(null),
    ifscCode: useRef(null),
    bankName: useRef(null),
  };

  /* =========================================================
     VALIDATION HELPERS
  ========================================================= */

  function validateField(name, value = form[name]) {
    let message = '';

    if (name === 'accountHolderName') {
      const clean = (value || '').trim();
      if (!clean) {
        message = 'Account holder name is required.';
      } else if (clean.length < 3) {
        message = 'Name must contain at least 3 characters.';
      } else if (clean.length > 80) {
        message = 'Name cannot exceed 80 characters.';
      } else if (!/^[A-Za-z]+(?:[ .'-][A-Za-z]+)*$/.test(clean)) {
        message = 'Please enter a valid account holder name (letters only).';
      }
    }

    if (name === 'accountNumber') {
      const clean = (value || '').trim();
      if (!clean) {
        message = 'Account number is required.';
      } else if (!/^\d{9,18}$/.test(clean)) {
        message = 'Account number must contain between 9 and 18 digits.';
      }
    }

    if (name === 'confirmAccountNumber') {
      const clean = (value || '').trim();
      if (!clean) {
        message = 'Please confirm your account number.';
      } else if (clean !== form.accountNumber) {
        message = 'Account numbers do not match.';
      }
    }

    if (name === 'ifscCode') {
      const clean = (value || '').trim().toUpperCase();
      if (!clean) {
        message = 'IFSC code is required.';
      } else if (!/^[A-Z]{4}0[A-Z0-9]{6}$/.test(clean)) {
        message = 'IFSC must be 11 characters (e.g. HDFC0001234, SBIN0000456).';
      }
    }

    if (name === 'bankName') {
      const clean = (value || '').trim();
      if (!clean) {
        message = 'Bank name is required.';
      } else if (clean.length < 2) {
        message = 'Bank name must contain at least 2 characters.';
      }
    }

    return message;
  }

  function validateAll() {
    const fields = ['accountHolderName', 'accountNumber', 'confirmAccountNumber', 'ifscCode', 'bankName'];
    const newErrors = {};

    fields.forEach((f) => {
      const msg = validateField(f);
      if (msg) newErrors[f] = msg;
    });

    setErrors(newErrors);
    setTouched({
      accountHolderName: true,
      accountNumber: true,
      confirmAccountNumber: true,
      ifscCode: true,
      bankName: true,
    });

    return newErrors;
  }

  function setField(name, value) {
    setForm((prev) => ({ ...prev, [name]: value }));
    setTouched((prev) => ({ ...prev, [name]: true }));
    setError('');
    const msg = validateField(name, value);
    setErrors((prev) => ({ ...prev, [name]: msg }));

    // Recheck confirmAccountNumber if accountNumber changes
    if (name === 'accountNumber' && form.confirmAccountNumber) {
      if (value !== form.confirmAccountNumber) {
        setErrors((prev) => ({ ...prev, confirmAccountNumber: 'Account numbers do not match.' }));
      } else {
        setErrors((prev) => ({ ...prev, confirmAccountNumber: '' }));
      }
    }
  }

  function handleBlur(name) {
    setTouched((prev) => ({ ...prev, [name]: true }));
    const msg = validateField(name);
    setErrors((prev) => ({ ...prev, [name]: msg }));
  }

  function handleNumberChange(name, value) {
    const clean = value.replace(/\D/g, '').slice(0, 18);
    setField(name, clean);
  }

  function handleIfscChange(value) {
    const clean = value.toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 11);
    setField('ifscCode', clean);

    // Auto-detect known bank name prefixes
    if (clean.startsWith('HDFC') && !form.bankName) setForm((p) => ({ ...p, bankName: 'HDFC Bank' }));
    else if (clean.startsWith('SBIN') && !form.bankName) setForm((p) => ({ ...p, bankName: 'State Bank of India' }));
    else if (clean.startsWith('ICIC') && !form.bankName) setForm((p) => ({ ...p, bankName: 'ICICI Bank' }));
    else if (clean.startsWith('UTIB') && !form.bankName) setForm((p) => ({ ...p, bankName: 'Axis Bank' }));
    else if (clean.startsWith('KKBK') && !form.bankName) setForm((p) => ({ ...p, bankName: 'Kotak Mahindra Bank' }));
  }

  function applyPreset(preset) {
    setForm({
      accountHolderName: preset.holder,
      accountNumber: preset.acc,
      confirmAccountNumber: preset.acc,
      ifscCode: preset.ifsc,
      bankName: preset.bank,
    });
    setErrors({});
    setTouched({
      accountHolderName: true,
      accountNumber: true,
      confirmAccountNumber: true,
      ifscCode: true,
      bankName: true,
    });
    setError('');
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
    try {
      await api.post('/application/bank-account', {
        accountHolderName: form.accountHolderName.trim(),
        accountNumber: form.accountNumber.trim(),
        confirmAccountNumber: form.confirmAccountNumber.trim(),
        ifscCode: form.ifscCode.trim().toUpperCase(),
        bankName: form.bankName.trim(),
      });
      await onAdvance();
    } catch (err) {
      setError(apiErrorMessage(err));
    } finally {
      setLoading(false);
    }
  }

  function getFieldClass(name) {
    if (!touched[name]) return inputClass;
    if (errors[name]) return `${inputClass} border-rose-400 focus:border-rose-500 focus:ring-2 focus:ring-rose-100`;
    if (form[name]) return `${inputClass} border-emerald-400 focus:border-emerald-500 focus:ring-2 focus:ring-emerald-100`;
    return inputClass;
  }

  function isValid(name) {
    return touched[name] && !errors[name] && form[name];
  }

  return (
    <Card className="p-6 sm:p-8 max-w-3xl">
      {/* Header */}
      <div className="mb-6">
        <div className="flex items-start justify-between gap-4">
          <div>
            <div className="flex items-center gap-2 mb-2">
              <span className="text-[11px] uppercase tracking-[0.18em] font-bold text-amber-600">Step 6 of 8</span>
              <span className="text-[10px] px-2 py-0.5 rounded-full bg-blue-50 text-blue-700 border border-blue-100 font-semibold">
                Disbursement Account
              </span>
            </div>
            <h2 className="text-2xl sm:text-3xl font-bold text-slate-950">Add Bank Account</h2>
            <p className="text-slate-600 text-sm mt-1 max-w-2xl">
              Provide your active savings or current account details where your approved loan funds will be disbursed.
            </p>
          </div>
          <div className="hidden sm:flex w-11 h-11 rounded-xl bg-slate-100 items-center justify-center text-lg shadow-sm">
            🏦
          </div>
        </div>

        {/* Progress Bar */}
        <div className="mt-5 h-1.5 rounded-full bg-slate-100 overflow-hidden">
          <div className="h-full w-[75%] bg-amber-400 rounded-full transition-all duration-500" />
        </div>
      </div>

      {/* Quick Bank Presets */}
      <div className="mb-6 rounded-2xl border border-slate-200 bg-slate-50/70 p-4">
        <div className="flex items-center justify-between gap-2 mb-2">
          <p className="text-xs font-bold text-slate-800 flex items-center gap-1.5">
            <span>⚡</span> Quick Sample Bank Accounts
          </p>
          <span className="text-[10px] text-slate-500">For review & demonstration</span>
        </div>
        <div className="flex flex-wrap gap-2">
          {SAMPLE_BANKS.map((b) => (
            <button
              key={b.bank}
              type="button"
              onClick={() => applyPreset(b)}
              className="inline-flex items-center gap-2 rounded-xl border border-slate-200 bg-white px-3 py-1.5 text-xs font-semibold text-slate-700 shadow-sm hover:border-amber-400 hover:text-slate-950 transition-all"
            >
              <span>{b.bank}</span>
              <span className="font-mono text-[10px] text-slate-400 font-normal">({b.ifsc})</span>
            </button>
          ))}
        </div>
      </div>

      {error && <Alert>{error}</Alert>}

      <form onSubmit={submit} noValidate className="space-y-4">
        <div className="grid sm:grid-cols-2 gap-x-6 gap-y-1">
          {/* Account Holder Name */}
          <div className="sm:col-span-2">
            <Field label="Account Holder Name" hint="As registered in your official bank account records">
              <div className="relative">
                <input
                  ref={fieldRefs.accountHolderName}
                  required
                  type="text"
                  maxLength={80}
                  autoComplete="name"
                  className={getFieldClass('accountHolderName')}
                  value={form.accountHolderName}
                  onChange={(e) => setField('accountHolderName', e.target.value)}
                  onBlur={() => handleBlur('accountHolderName')}
                  placeholder="e.g. Rahul Sharma"
                />
                {isValid('accountHolderName') && (
                  <span className="absolute right-3.5 top-1/2 -translate-y-1/2 text-emerald-500 font-bold">✓</span>
                )}
              </div>
              {touched.accountHolderName && errors.accountHolderName && (
                <p className="text-xs text-rose-600 mt-1 font-semibold">{errors.accountHolderName}</p>
              )}
            </Field>
          </div>

          {/* Account Number */}
          <Field label="Bank Account Number" hint="9 to 18 digits numeric">
            <div className="relative">
              <input
                ref={fieldRefs.accountNumber}
                required
                type="text"
                inputMode="numeric"
                maxLength={18}
                autoComplete="off"
                className={`${getFieldClass('accountNumber')} font-mono`}
                value={form.accountNumber}
                onChange={(e) => handleNumberChange('accountNumber', e.target.value)}
                onBlur={() => handleBlur('accountNumber')}
                placeholder="50100234567890"
              />
              {isValid('accountNumber') && (
                <span className="absolute right-3.5 top-1/2 -translate-y-1/2 text-emerald-500 font-bold">✓</span>
              )}
            </div>
            {touched.accountNumber && errors.accountNumber && (
              <p className="text-xs text-rose-600 mt-1 font-semibold">{errors.accountNumber}</p>
            )}
          </Field>

          {/* Confirm Account Number */}
          <Field label="Confirm Account Number" hint="Re-enter to verify accuracy">
            <div className="relative">
              <input
                ref={fieldRefs.confirmAccountNumber}
                required
                type="text"
                inputMode="numeric"
                maxLength={18}
                autoComplete="off"
                className={`${getFieldClass('confirmAccountNumber')} font-mono`}
                value={form.confirmAccountNumber}
                onChange={(e) => handleNumberChange('confirmAccountNumber', e.target.value)}
                onBlur={() => handleBlur('confirmAccountNumber')}
                placeholder="Re-enter account number"
              />
              {isValid('confirmAccountNumber') && (
                <span className="absolute right-3.5 top-1/2 -translate-y-1/2 text-emerald-500 font-bold">✓</span>
              )}
            </div>
            {touched.confirmAccountNumber && errors.confirmAccountNumber && (
              <p className="text-xs text-rose-600 mt-1 font-semibold">{errors.confirmAccountNumber}</p>
            )}
          </Field>

          {/* IFSC Code */}
          <Field label="IFSC Code" hint="11-character Indian Financial System Code">
            <div className="relative">
              <input
                ref={fieldRefs.ifscCode}
                required
                type="text"
                maxLength={11}
                autoComplete="off"
                spellCheck="false"
                className={`${getFieldClass('ifscCode')} font-mono uppercase`}
                value={form.ifscCode}
                onChange={(e) => handleIfscChange(e.target.value)}
                onBlur={() => handleBlur('ifscCode')}
                placeholder="HDFC0001234"
              />
              {isValid('ifscCode') && (
                <span className="absolute right-3.5 top-1/2 -translate-y-1/2 text-emerald-500 font-bold">✓</span>
              )}
            </div>
            {touched.ifscCode && errors.ifscCode && (
              <p className="text-xs text-rose-600 mt-1 font-semibold">{errors.ifscCode}</p>
            )}
          </Field>

          {/* Bank Name */}
          <Field label="Bank Name" hint="Full bank institution name">
            <div className="relative">
              <input
                ref={fieldRefs.bankName}
                required
                type="text"
                maxLength={80}
                autoComplete="off"
                className={getFieldClass('bankName')}
                value={form.bankName}
                onChange={(e) => setField('bankName', e.target.value)}
                onBlur={() => handleBlur('bankName')}
                placeholder="HDFC Bank"
              />
              {isValid('bankName') && (
                <span className="absolute right-3.5 top-1/2 -translate-y-1/2 text-emerald-500 font-bold">✓</span>
              )}
            </div>
            {touched.bankName && errors.bankName && (
              <p className="text-xs text-rose-600 mt-1 font-semibold">{errors.bankName}</p>
            )}
          </Field>
        </div>

        {/* Security Assurance */}
        <div className="rounded-xl border border-slate-200 bg-slate-50 p-4 flex items-center gap-3">
          <span className="text-lg">🔒</span>
          <p className="text-xs text-slate-500 leading-relaxed">
            Your bank details will only be used for automated penny-drop verification and direct NEFT/RTGS loan disbursement.
          </p>
        </div>

        {/* Submit */}
        <div className="flex justify-end pt-4 border-t border-slate-200">
          <Button type="submit" variant="gold" disabled={loading} className="min-w-[200px]">
            {loading ? 'Saving Bank Details…' : 'Continue to Declaration →'}
          </Button>
        </div>
      </form>
    </Card>
  );
}
