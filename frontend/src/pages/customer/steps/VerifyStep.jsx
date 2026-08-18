import { useEffect, useState } from 'react';
import api, { apiErrorMessage } from '../../../lib/api';
import { Button, Field, inputClass, Alert, Card } from '../../../components/ui';

export default function VerifyStep({ user, onAdvance }) {
  return (
    <Card className="p-6 sm:p-8">
      {/* Header */}
      <div className="mb-6">
        <div className="flex items-start justify-between gap-4">
          <div>
            <div className="flex items-center gap-2 mb-2">
              <span className="text-[11px] uppercase tracking-[0.18em] font-bold text-amber-600">Step 2 of 8</span>
              <span className="text-[10px] px-2 py-0.5 rounded-full bg-blue-50 text-blue-700 border border-blue-100 font-semibold">
                Communication Channels
              </span>
            </div>
            <h2 className="text-2xl sm:text-3xl font-bold text-slate-950">Email & Phone Verification</h2>
            <p className="text-slate-600 text-sm mt-1 max-w-2xl">
              In accordance with lending guidelines, you must verify both your email address and mobile phone number before proceeding to KYC.
            </p>
          </div>
          <div className="hidden sm:flex w-11 h-11 rounded-xl bg-slate-100 items-center justify-center text-lg shadow-sm">
            🛡️
          </div>
        </div>

        {/* Progress Bar */}
        <div className="mt-5 h-1.5 rounded-full bg-slate-100 overflow-hidden">
          <div className="h-full w-[25%] bg-amber-400 rounded-full transition-all duration-500" />
        </div>
      </div>

      <div className="grid sm:grid-cols-2 gap-6">
        <EmailBlock verified={user?.emailVerified} email={user?.email} onAdvance={onAdvance} />
        <PhoneBlock verified={user?.phoneVerified} phone={user?.phone} onAdvance={onAdvance} />
      </div>
    </Card>
  );
}

function EmailBlock({ verified, email, onAdvance }) {
  const [sent, setSent] = useState(false);
  const [devOtp, setDevOtp] = useState('');
  const [code, setCode] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const [countdown, setCountdown] = useState(0);

  useEffect(() => {
    if (countdown > 0) {
      const timer = setTimeout(() => setCountdown(countdown - 1), 1000);
      return () => clearTimeout(timer);
    }
  }, [countdown]);

  async function send() {
    setError('');
    setLoading(true);
    try {
      const { data } = await api.post('/auth/email/send-otp');
      setDevOtp(data.devOtp);
      setCode(data.devOtp || '');
      setSent(true);
      setCountdown(30);
    } catch (err) {
      setError(apiErrorMessage(err));
    } finally {
      setLoading(false);
    }
  }

  async function verify(e) {
    e.preventDefault();
    if (!/^\d{6}$/.test(code.trim())) {
      setError('Please enter the 6-digit verification code.');
      return;
    }
    setError('');
    setLoading(true);
    try {
      await api.post('/auth/email/verify-otp', { code: code.trim() });
      await onAdvance();
    } catch (err) {
      setError(apiErrorMessage(err));
    } finally {
      setLoading(false);
    }
  }

  if (verified) {
    return (
      <div className="border border-emerald-300 bg-emerald-50/70 rounded-2xl p-6 flex flex-col justify-between">
        <div>
          <div className="flex items-center gap-2 mb-2">
            <span className="w-6 h-6 rounded-full bg-emerald-600 text-white flex items-center justify-center text-xs font-bold">✓</span>
            <p className="text-base font-bold text-emerald-950">Email Verified</p>
          </div>
          <p className="text-xs text-emerald-800 font-mono break-all">{email}</p>
        </div>
        <p className="text-[11px] text-emerald-700 mt-4">Verified & secured for loan communication.</p>
      </div>
    );
  }

  return (
    <div className="border border-slate-200 bg-white rounded-2xl p-6 shadow-sm">
      <div className="flex items-center justify-between mb-2">
        <p className="text-base font-bold text-slate-900">Email Address</p>
        <span className="text-[10px] px-2 py-0.5 rounded-full bg-amber-100 text-amber-800 font-semibold">Pending</span>
      </div>
      <p className="text-xs text-slate-500 font-mono mb-4">{email || 'No email on file'}</p>

      {error && <Alert>{error}</Alert>}

      {!sent ? (
        <Button variant="outline" onClick={send} disabled={loading || !email} className="w-full">
          {loading ? 'Sending Verification Code…' : 'Send Verification Code'}
        </Button>
      ) : (
        <form onSubmit={verify} className="space-y-3">
          <Alert type="info">
            Simulated Email — your code is <strong className="font-mono">{devOtp}</strong> (auto-filled below).
          </Alert>

          <Field label="Enter 6-Digit Email Code">
            <input
              required
              maxLength={6}
              inputMode="numeric"
              className={`${inputClass} tracking-widest text-center font-mono text-lg font-bold`}
              value={code}
              onChange={(e) => {
                setCode(e.target.value.replace(/\D/g, '').slice(0, 6));
                setError('');
              }}
              placeholder="000000"
            />
          </Field>

          <Button type="submit" variant="gold" disabled={loading} className="w-full">
            {loading ? 'Verifying…' : 'Verify Email'}
          </Button>

          <div className="text-center pt-2">
            <button
              type="button"
              onClick={send}
              disabled={countdown > 0 || loading}
              className="text-xs text-slate-500 hover:text-slate-900 disabled:opacity-50 underline"
            >
              {countdown > 0 ? `Resend code in ${countdown}s` : 'Resend Email Code'}
            </button>
          </div>
        </form>
      )}
    </div>
  );
}

function PhoneBlock({ verified, phone: existingPhone, onAdvance }) {
  const [phone, setPhone] = useState(existingPhone || '');
  const [sent, setSent] = useState(false);
  const [devOtp, setDevOtp] = useState('');
  const [code, setCode] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const [countdown, setCountdown] = useState(0);

  useEffect(() => {
    if (countdown > 0) {
      const timer = setTimeout(() => setCountdown(countdown - 1), 1000);
      return () => clearTimeout(timer);
    }
  }, [countdown]);

  async function send() {
    const cleanPhone = phone.replace(/\D/g, '');
    if (!cleanPhone || !/^[6-9]\d{9}$/.test(cleanPhone)) {
      setError('Please enter a valid 10-digit Indian mobile number.');
      return;
    }
    setError('');
    setLoading(true);
    try {
      const { data } = await api.post('/auth/phone/send-otp', { phone: cleanPhone });
      setDevOtp(data.devOtp);
      setCode(data.devOtp || '');
      setSent(true);
      setCountdown(30);
    } catch (err) {
      setError(apiErrorMessage(err));
    } finally {
      setLoading(false);
    }
  }

  async function verify(e) {
    e.preventDefault();
    if (!/^\d{6}$/.test(code.trim())) {
      setError('Please enter the 6-digit SMS OTP.');
      return;
    }
    setError('');
    setLoading(true);
    try {
      await api.post('/auth/phone/verify-otp', { code: code.trim() });
      await onAdvance();
    } catch (err) {
      setError(apiErrorMessage(err));
    } finally {
      setLoading(false);
    }
  }

  if (verified) {
    return (
      <div className="border border-emerald-300 bg-emerald-50/70 rounded-2xl p-6 flex flex-col justify-between">
        <div>
          <div className="flex items-center gap-2 mb-2">
            <span className="w-6 h-6 rounded-full bg-emerald-600 text-white flex items-center justify-center text-xs font-bold">✓</span>
            <p className="text-base font-bold text-emerald-950">Phone Verified</p>
          </div>
          <p className="text-xs text-emerald-800 font-mono">{existingPhone}</p>
        </div>
        <p className="text-[11px] text-emerald-700 mt-4">Verified & secured for SMS and OTP alerts.</p>
      </div>
    );
  }

  return (
    <div className="border border-slate-200 bg-white rounded-2xl p-6 shadow-sm">
      <div className="flex items-center justify-between mb-2">
        <p className="text-base font-bold text-slate-900">Mobile Phone</p>
        <span className="text-[10px] px-2 py-0.5 rounded-full bg-amber-100 text-amber-800 font-semibold">Pending</span>
      </div>
      <p className="text-xs text-slate-500 mb-4">A one-time OTP will be sent to confirm your number.</p>

      {error && <Alert>{error}</Alert>}

      {!sent ? (
        <div className="space-y-3">
          <Field label="10-Digit Mobile Number">
            <input
              type="tel"
              inputMode="numeric"
              maxLength={10}
              className={`${inputClass} font-mono`}
              value={phone}
              onChange={(e) => {
                setPhone(e.target.value.replace(/\D/g, '').slice(0, 10));
                setError('');
              }}
              placeholder="9876543210"
            />
          </Field>
          <Button variant="outline" onClick={send} disabled={loading || !phone} className="w-full">
            {loading ? 'Sending SMS OTP…' : 'Send Phone OTP'}
          </Button>
        </div>
      ) : (
        <form onSubmit={verify} className="space-y-3">
          <Alert type="info">
            Simulated SMS — your OTP is <strong className="font-mono">{devOtp}</strong> (auto-filled below).
          </Alert>

          <Field label="Enter 6-Digit Phone OTP">
            <input
              required
              maxLength={6}
              inputMode="numeric"
              className={`${inputClass} tracking-widest text-center font-mono text-lg font-bold`}
              value={code}
              onChange={(e) => {
                setCode(e.target.value.replace(/\D/g, '').slice(0, 6));
                setError('');
              }}
              placeholder="000000"
            />
          </Field>

          <Button type="submit" variant="gold" disabled={loading} className="w-full">
            {loading ? 'Verifying Phone…' : 'Verify Phone'}
          </Button>

          <div className="flex items-center justify-between text-xs pt-2">
            <button
              type="button"
              onClick={() => {
                setSent(false);
                setCode('');
              }}
              className="text-slate-500 hover:text-slate-900 underline"
            >
              Change Phone Number
            </button>
            <button
              type="button"
              onClick={send}
              disabled={countdown > 0 || loading}
              className="text-slate-500 hover:text-slate-900 disabled:opacity-50 underline"
            >
              {countdown > 0 ? `Resend in ${countdown}s` : 'Resend SMS OTP'}
            </button>
          </div>
        </form>
      )}
    </div>
  );
}
