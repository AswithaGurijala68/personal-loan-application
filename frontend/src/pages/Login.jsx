import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import api, { apiErrorMessage } from '../lib/api';
import { useAuth } from '../context/AuthContext';
import { Button, Field, inputClass, Alert } from '../components/ui';

export default function Login() {
  const [tab, setTab] = useState('email');
  const [mode, setMode] = useState('login');
  const navigate = useNavigate();
  const { user, loginWithToken } = useAuth();

  useEffect(() => {
    if (user) {
      if (user.role === 'admin') {
        navigate('/admin', { replace: true });
      } else {
        navigate('/', { replace: true });
      }
    }
  }, [user, navigate]);

  function handleSuccess(token, loggedInUser) {
    loginWithToken(token, loggedInUser);

    if (loggedInUser?.role === 'admin') {
      navigate('/admin');
    } else {
      navigate('/');
    }
  }

  return (
    <div className="min-h-screen bg-slate-950 p-3 sm:p-6 lg:p-10 flex items-center justify-center relative overflow-hidden">
      <div className="absolute -top-40 -right-40 w-[520px] h-[520px] rounded-full bg-amber-400/10 blur-3xl" />
      <div className="absolute -bottom-48 -left-40 w-[520px] h-[520px] rounded-full bg-blue-500/10 blur-3xl" />

      <div className="relative w-full max-w-6xl min-h-[680px] grid lg:grid-cols-[1.05fr_.95fr] bg-white rounded-[28px] overflow-hidden shadow-2xl">

        <section className="bg-gradient-to-br from-slate-950 via-slate-900 to-slate-800 text-white p-8 sm:p-12 lg:p-14 flex flex-col justify-between">
          <div>
            <div className="flex items-center gap-3 mb-14">
              <span className="w-11 h-11 rounded-xl bg-amber-400 text-slate-950 flex items-center justify-center font-black text-xl">
                E
              </span>

              <div>
                <p className="font-display font-bold text-xl tracking-tight">
                  EZFINANZ
                </p>
                <p className="text-[10px] uppercase tracking-[0.2em] text-white/40">
                  Personal Finance
                </p>
              </div>
            </div>

            <div className="inline-flex items-center gap-2 rounded-full border border-white/10 bg-white/5 px-3 py-1.5 text-xs text-white/70 mb-5">
              <span className="w-1.5 h-1.5 rounded-full bg-emerald-400" />
              Fast, simple & secure loan application
            </div>

            <h1 className="font-display text-4xl sm:text-5xl lg:text-[54px] leading-[1.05] tracking-tight font-bold mb-6">
              Your loan journey,
              <br />
              <span className="text-amber-400">
                without the paperwork.
              </span>
            </h1>

            <p className="text-white/60 leading-relaxed max-w-lg">
              Complete KYC, check your eligibility, choose your EMI and submit
              your application online. Every stage is tracked from verification
              to disbursement.
            </p>
          </div>

          <div className="grid grid-cols-3 gap-3 mt-12 max-w-lg">
            {[
              ['8', 'guided steps'],
              ['12%', 'starting rate*'],
              ['6–36', 'month tenure'],
            ].map(([value, label]) => (
              <div
                key={label}
                className="rounded-2xl border border-white/10 bg-white/5 p-4"
              >
                <p className="font-display text-xl font-bold text-white">
                  {value}
                </p>

                <p className="text-[11px] text-white/40 mt-1">
                  {label}
                </p>
              </div>
            ))}
          </div>

          <p className="text-[10px] text-white/30 mt-5">
            *Illustrative rate for this demonstration application.
          </p>
        </section>

        <section className="p-6 sm:p-10 lg:p-14 flex flex-col justify-center">
          <div className="max-w-md w-full mx-auto">

            <div className="mb-8">
              <p className="text-[11px] uppercase tracking-[0.18em] font-bold text-amber-600 mb-2">
                Welcome to EZFINANZ
              </p>

              <h2 className="text-3xl font-bold text-slate-950">
                {mode === 'signup'
                  ? 'Create your account'
                  : 'Sign in to continue'}
              </h2>

              <p className="text-sm text-slate-500 mt-2">
                {mode === 'signup'
                  ? 'Create an account to start your personal loan application.'
                  : 'Use your preferred verification method.'}
              </p>
            </div>

            <div className="flex gap-1 mb-7 bg-slate-100 rounded-xl p-1">
              {['email', 'phone', 'oauth'].map((t) => (
                <button
                  key={t}
                  type="button"
                  onClick={() => setTab(t)}
                  className={`flex-1 py-2.5 rounded-lg text-sm font-semibold transition-all ${
                    tab === t
                      ? 'bg-white shadow-sm text-slate-950'
                      : 'text-slate-400 hover:text-slate-700'
                  }`}
                >
                  {t === 'oauth'
                    ? 'Google'
                    : t === 'phone'
                      ? 'Phone'
                      : 'Email'}
                </button>
              ))}
            </div>

            {tab === 'email' && (
              <EmailForm
                mode={mode}
                setMode={setMode}
                onSuccess={handleSuccess}
              />
            )}

            {tab === 'phone' && (
              <PhoneForm onSuccess={handleSuccess} />
            )}

            {tab === 'oauth' && (
              <OAuthForm onSuccess={handleSuccess} />
            )}

            <div className="mt-8 pt-5 border-t border-slate-100 flex items-center justify-center gap-2 text-xs text-slate-400">
              <span>🔒</span>
              Your session is protected with secure authentication
            </div>
          </div>
        </section>
      </div>
    </div>
  );
}


/* =========================================================
   EMAIL LOGIN / SIGNUP
========================================================= */

function EmailForm({ mode, setMode, onSuccess }) {
  const [form, setForm] = useState({
    email: '',
    password: '',
    phone: '',
  });

  const [errors, setErrors] = useState({});
  const [serverError, setServerError] = useState('');
  const [loading, setLoading] = useState(false);

  function validate() {
    const newErrors = {};

    const email = form.email.trim();
    const password = form.password;
    const phone = form.phone.replace(/\D/g, '');

    if (!email) {
      newErrors.email = 'Email address is required.';
    } else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      newErrors.email = 'Please enter a valid email address.';
    }

    if (!password) {
      newErrors.password = 'Password is required.';
    } else if (
      mode === 'login' &&
      password.length < 6
    ) {
      newErrors.password =
        'Password must be at least 6 characters.';
    } else if (
      mode === 'signup' &&
      (
        password.length < 8 ||
        !/[A-Z]/.test(password) ||
        !/[a-z]/.test(password) ||
        !/[0-9]/.test(password)
      )
    ) {
      newErrors.password =
        'Use at least 8 characters with uppercase, lowercase and a number.';
    }

    if (mode === 'signup') {
      if (!phone) {
        newErrors.phone = 'Phone number is required.';
      } else if (!/^[6-9]\d{9}$/.test(phone)) {
        newErrors.phone =
          'Enter a valid 10-digit Indian mobile number.';
      }
    }

    setErrors(newErrors);

    return Object.keys(newErrors).length === 0;
  }

  function handleChange(field, value) {
    setForm((prev) => ({
      ...prev,
      [field]: value,
    }));

    setErrors((prev) => ({
      ...prev,
      [field]: '',
    }));

    setServerError('');
  }

  async function submit(e) {
    e.preventDefault();

    setServerError('');

    if (!validate()) {
      return;
    }

    setLoading(true);

    try {
      const endpoint =
        mode === 'signup'
          ? '/auth/signup'
          : '/auth/login';

      const payload =
        mode === 'signup'
          ? {
              email: form.email.trim(),
              password: form.password,
              phone: form.phone.replace(/\D/g, ''),
            }
          : {
              email: form.email.trim(),
              password: form.password,
            };

      const { data } = await api.post(
        endpoint,
        payload
      );

      onSuccess(data.token, data.user);
    } catch (err) {
      setServerError(apiErrorMessage(err));
    } finally {
      setLoading(false);
    }
  }

  return (
    <form onSubmit={submit} noValidate>

      {serverError && (
        <Alert>
          {serverError}
        </Alert>
      )}

      <Field label="Email address">
        <input
          type="email"
          className={`${inputClass} ${
            errors.email
              ? 'border-red-400 focus:border-red-500 focus:ring-red-100'
              : ''
          }`}
          value={form.email}
          onChange={(e) =>
            handleChange('email', e.target.value)
          }
          placeholder="you@example.com"
          autoComplete="email"
        />

        {errors.email && (
          <p className="text-xs text-red-500 mt-1.5">
            {errors.email}
          </p>
        )}
      </Field>

      {mode === 'signup' && (
        <Field
          label="Phone number"
          hint="Used later for OTP verification"
        >
          <input
            type="tel"
            inputMode="numeric"
            maxLength={10}
            className={`${inputClass} ${
              errors.phone
                ? 'border-red-400 focus:border-red-500 focus:ring-red-100'
                : ''
            }`}
            value={form.phone}
            onChange={(e) => {
              const value = e.target.value
                .replace(/\D/g, '')
                .slice(0, 10);

              handleChange('phone', value);
            }}
            placeholder="9876543210"
            autoComplete="tel"
          />

          {errors.phone && (
            <p className="text-xs text-red-500 mt-1.5">
              {errors.phone}
            </p>
          )}
        </Field>
      )}

      <Field label="Password">
        <input
          type="password"
          className={`${inputClass} ${
            errors.password
              ? 'border-red-400 focus:border-red-500 focus:ring-red-100'
              : ''
          }`}
          value={form.password}
          onChange={(e) =>
            handleChange('password', e.target.value)
          }
          placeholder="Enter your password"
          autoComplete={
            mode === 'signup'
              ? 'new-password'
              : 'current-password'
          }
        />

        {errors.password && (
          <p className="text-xs text-red-500 mt-1.5">
            {errors.password}
          </p>
        )}

        {mode === 'signup' && !errors.password && (
          <p className="text-[11px] text-slate-400 mt-1.5">
            Minimum 8 characters with uppercase,
            lowercase and a number.
          </p>
        )}
      </Field>

      <Button
        type="submit"
        variant="gold"
        className="w-full mt-2"
        disabled={loading}
      >
        {loading
          ? 'Please wait…'
          : mode === 'signup'
            ? 'Create account'
            : 'Log in'}
      </Button>

      <p className="text-sm text-center mt-4 text-ink/60">
        {mode === 'signup'
          ? 'Already have an account?'
          : 'New to EZFINANZ?'}{' '}

        <button
          type="button"
          onClick={() => {
            setMode(
              mode === 'signup'
                ? 'login'
                : 'signup'
            );

            setErrors({});
            setServerError('');
          }}
          className="text-navy font-medium underline"
        >
          {mode === 'signup'
            ? 'Log in'
            : 'Sign up'}
        </button>
      </p>
    </form>
  );
}


/* =========================================================
   PHONE LOGIN / SIGNUP
========================================================= */

function PhoneForm({ onSuccess }) {
  const [phone, setPhone] = useState('');
  const [email, setEmail] = useState('');
  const [code, setCode] = useState('');
  const [devOtp, setDevOtp] = useState('');
  const [stage, setStage] = useState('enter');

  const [error, setError] = useState('');
  const [fieldError, setFieldError] = useState('');
  const [emailError, setEmailError] = useState('');
  const [loading, setLoading] = useState(false);

  async function sendOtp(e) {
    e.preventDefault();

    setError('');
    setFieldError('');
    setEmailError('');

    const cleanPhone = phone.replace(/\D/g, '');

    if (!cleanPhone) {
      setFieldError('Phone number is required.');
      return;
    }

    if (!/^[6-9]\d{9}$/.test(cleanPhone)) {
      setFieldError(
        'Enter a valid 10-digit Indian mobile number.'
      );
      return;
    }

    setLoading(true);

    try {
      const { data } = await api.post(
        '/auth/phone/start',
        {
          phone: cleanPhone,
        }
      );

      setPhone(cleanPhone);
      setDevOtp(data.devOtp);
      setStage('verify');
    } catch (err) {
      setError(apiErrorMessage(err));
    } finally {
      setLoading(false);
    }
  }

  async function verify(e) {
    e.preventDefault();

    setError('');
    setFieldError('');
    setEmailError('');

    if (!/^\d{6}$/.test(code)) {
      setFieldError(
        'Please enter the 6-digit OTP.'
      );
      return;
    }

    const cleanEmail = email.trim().toLowerCase();

    if (!cleanEmail) {
      setEmailError(
        'Email address is required.'
      );
      return;
    }

    if (
      !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(cleanEmail)
    ) {
      setEmailError(
        'Please enter a valid email address.'
      );
      return;
    }

    setLoading(true);

    try {
      const { data } = await api.post(
        '/auth/phone/verify',
        {
          phone,
          code,
          email: cleanEmail,
        }
      );

      onSuccess(
        data.token,
        data.user
      );
    } catch (err) {
      setError(apiErrorMessage(err));
    } finally {
      setLoading(false);
    }
  }

  if (stage === 'enter') {
    return (
      <form onSubmit={sendOtp} noValidate>

        {error && (
          <Alert>
            {error}
          </Alert>
        )}

        <Field
          label="Phone number"
          hint="We'll text you a one-time code"
        >
          <input
            type="tel"
            inputMode="numeric"
            maxLength={10}
            className={`${inputClass} ${
              fieldError
                ? 'border-red-400 focus:border-red-500 focus:ring-red-100'
                : ''
            }`}
            value={phone}
            onChange={(e) => {
              const value = e.target.value
                .replace(/\D/g, '')
                .slice(0, 10);

              setPhone(value);
              setFieldError('');
              setError('');
            }}
            placeholder="9876543210"
            autoComplete="tel"
          />

          {fieldError && (
            <p className="text-xs text-red-500 mt-1.5">
              {fieldError}
            </p>
          )}
        </Field>

        <Button
          type="submit"
          variant="gold"
          className="w-full mt-2"
          disabled={loading}
        >
          {loading
            ? 'Sending…'
            : 'Send OTP'}
        </Button>
      </form>
    );
  }

  return (
    <form onSubmit={verify} noValidate>

      {error && (
        <Alert>
          {error}
        </Alert>
      )}

      <Alert type="info">
        Simulated SMS provider — your code is{' '}
        <span className="font-mono font-semibold">
          {devOtp}
        </span>{' '}
        (auto-filled below for testing).
      </Alert>

      <Field label="Enter OTP">
        <input
          required
          inputMode="numeric"
          className={`${inputClass} tracking-widest text-center font-mono text-lg ${
            fieldError
              ? 'border-red-400 focus:border-red-500 focus:ring-red-100'
              : ''
          }`}
          maxLength={6}
          value={code}
          onChange={(e) => {
            const value = e.target.value
              .replace(/\D/g, '')
              .slice(0, 6);

            setCode(value);
            setFieldError('');
            setError('');
          }}
          placeholder="000000"
        />

        {fieldError && (
          <p className="text-xs text-red-500 mt-1.5">
            {fieldError}
          </p>
        )}
      </Field>

      {/* NEW: EMAIL FOR PHONE-ONLY SIGNUP */}
      <Field
        label="Email address"
        hint="We'll verify this email in the next application step"
      >
        <input
          type="email"
          className={`${inputClass} ${
            emailError
              ? 'border-red-400 focus:border-red-500 focus:ring-red-100'
              : ''
          }`}
          value={email}
          onChange={(e) => {
            setEmail(e.target.value);
            setEmailError('');
            setError('');
          }}
          placeholder="you@example.com"
          autoComplete="email"
        />

        {emailError && (
          <p className="text-xs text-red-500 mt-1.5">
            {emailError}
          </p>
        )}
      </Field>

      <Button
        type="submit"
        variant="gold"
        className="w-full mt-2"
        disabled={loading}
      >
        {loading
          ? 'Verifying…'
          : 'Verify & continue'}
      </Button>

      <button
        type="button"
        onClick={() => {
          setStage('enter');
          setCode('');
          setDevOtp('');
          setEmail('');
          setError('');
          setFieldError('');
          setEmailError('');
        }}
        className="w-full text-sm text-slate-500 hover:text-slate-900 mt-4"
      >
        ← Change phone number
      </button>
    </form>
  );
}


/* =========================================================
   GOOGLE / MOCK OAUTH
========================================================= */

function OAuthForm({ onSuccess }) {
  const [email, setEmail] = useState('');
  const [name, setName] = useState('');

  const [errors, setErrors] = useState({});
  const [serverError, setServerError] = useState('');
  const [loading, setLoading] = useState(false);

  function validate() {
    const newErrors = {};

    const cleanName = name.trim();
    const cleanEmail = email.trim();

    if (!cleanName) {
      newErrors.name =
        'Google account name is required.';
    } else if (cleanName.length < 2) {
      newErrors.name =
        'Please enter a valid name.';
    }

    if (!cleanEmail) {
      newErrors.email =
        'Google email is required.';
    } else if (
      !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(cleanEmail)
    ) {
      newErrors.email =
        'Please enter a valid email address.';
    }

    setErrors(newErrors);

    return Object.keys(newErrors).length === 0;
  }

  async function submit(e) {
    e.preventDefault();

    setServerError('');

    if (!validate()) {
      return;
    }

    setLoading(true);

    try {
      const { data } = await api.post(
        '/auth/oauth/google',
        {
          email: email.trim(),
          name: name.trim(),
        }
      );

      onSuccess(
        data.token,
        data.user
      );
    } catch (err) {
      setServerError(apiErrorMessage(err));
    } finally {
      setLoading(false);
    }
  }

  return (
    <form onSubmit={submit} noValidate>

      {serverError && (
        <Alert>
          {serverError}
        </Alert>
      )}

      <Alert type="info">
        This is a simulated Google OAuth flow for the
        technical challenge.
      </Alert>

      <Field label="Google account name">
        <input
          type="text"
          className={`${inputClass} ${
            errors.name
              ? 'border-red-400 focus:border-red-500 focus:ring-red-100'
              : ''
          }`}
          value={name}
          onChange={(e) => {
            setName(e.target.value);
            setErrors((prev) => ({
              ...prev,
              name: '',
            }));
          }}
          placeholder="Your name"
          autoComplete="name"
        />

        {errors.name && (
          <p className="text-xs text-red-500 mt-1.5">
            {errors.name}
          </p>
        )}
      </Field>

      <Field label="Google email">
        <input
          type="email"
          className={`${inputClass} ${
            errors.email
              ? 'border-red-400 focus:border-red-500 focus:ring-red-100'
              : ''
          }`}
          value={email}
          onChange={(e) => {
            setEmail(e.target.value);
            setErrors((prev) => ({
              ...prev,
              email: '',
            }));
          }}
          placeholder="you@example.com"
          autoComplete="email"
        />

        {errors.email && (
          <p className="text-xs text-red-500 mt-1.5">
            {errors.email}
          </p>
        )}
      </Field>

      <Button
        type="submit"
        variant="gold"
        className="w-full mt-2"
        disabled={loading}
      >
        {loading
          ? 'Connecting…'
          : 'Continue with Google'}
      </Button>
    </form>
  );
}