import { useEffect, useRef, useState } from 'react';
import api, { apiErrorMessage } from '../../../lib/api';
import {
  Button,
  Field,
  inputClass,
  Alert,
  Card,
} from '../../../components/ui';

export default function KycStep({ onAdvance }) {
  const [form, setForm] = useState({
    fullName: '',
    dob: '',
    gender: '',
    address: '',
    idType: 'Aadhaar',
    idNumber: '',
  });

  const [errors, setErrors] = useState({});
  const [touched, setTouched] = useState({});
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const fieldRefs = {
    fullName: useRef(null),
    dob: useRef(null),
    gender: useRef(null),
    address: useRef(null),
    idType: useRef(null),
    idNumber: useRef(null),
  };

  /* =========================================================
     VALIDATION HELPERS
  ========================================================= */

  function getAge(dob) {
    if (!dob) return null;

    const birthDate = new Date(`${dob}T00:00:00`);
    const today = new Date();

    let age = today.getFullYear() - birthDate.getFullYear();

    const monthDifference =
      today.getMonth() - birthDate.getMonth();

    if (
      monthDifference < 0 ||
      (
        monthDifference === 0 &&
        today.getDate() < birthDate.getDate()
      )
    ) {
      age--;
    }

    return age;
  }

  function validateField(name, value = form[name]) {
    let message = '';

    if (name === 'fullName') {
      const cleaned = value.trim();

      if (!cleaned) {
        message = 'Full name is required.';
      } else if (cleaned.length < 3) {
        message = 'Full name must contain at least 3 characters.';
      } else if (cleaned.length > 60) {
        message = 'Full name cannot exceed 60 characters.';
      } else if (!/^[A-Za-z]+(?:[ .'-][A-Za-z]+)*$/.test(cleaned)) {
        message =
          'Use letters, spaces, apostrophes, hyphens or periods only.';
      }
    }

    if (name === 'dob') {
      if (!value) {
        message = 'Date of birth is required.';
      } else {
        const selectedDate = new Date(`${value}T00:00:00`);
        const today = new Date();

        if (Number.isNaN(selectedDate.getTime())) {
          message = 'Please enter a valid date of birth.';
        } else if (selectedDate > today) {
          message = 'Date of birth cannot be in the future.';
        } else {
          const age = getAge(value);

          if (age < 18) {
            message =
              'You must be at least 18 years old to apply.';
          } else if (age > 100) {
            message =
              'Please enter a valid date of birth.';
          }
        }
      }
    }

    if (name === 'gender') {
      if (!value) {
        message = 'Please select your gender.';
      }
    }

    if (name === 'address') {
      const cleaned = value.trim();

      if (!cleaned) {
        message = 'Current address is required.';
      } else if (cleaned.length < 10) {
        message =
          'Please enter your complete address.';
      } else if (cleaned.length > 250) {
        message =
          'Address cannot exceed 250 characters.';
      }
    }

    if (name === 'idType') {
      if (!value) {
        message = 'Please select an ID type.';
      }
    }

    if (name === 'idNumber') {
      const cleaned = value.trim().toUpperCase();

      if (!cleaned) {
        message = `${form.idType} number is required.`;
      } else {
        switch (form.idType) {
          case 'Aadhaar':
            if (!/^\d{12}$/.test(cleaned)) {
              message =
                'Aadhaar number must contain exactly 12 digits.';
            }
            break;

          case 'PAN':
            if (!/^[A-Z]{5}[0-9]{4}[A-Z]$/.test(cleaned)) {
              message =
                'Enter a valid 10-character PAN number.';
            }
            break;

          case 'Passport':
            if (!/^[A-Z][0-9]{7}$/.test(cleaned)) {
              message =
                'Enter a valid passport number.';
            }
            break;

          case 'Voter ID':
            if (!/^[A-Z]{3}[0-9]{7}$/.test(cleaned)) {
              message =
                'Enter a valid Voter ID number.';
            }
            break;

          default:
            break;
        }
      }
    }

    return message;
  }

  function validateAll() {
    const fields = [
      'fullName',
      'dob',
      'gender',
      'address',
      'idType',
      'idNumber',
    ];

    const newErrors = {};

    fields.forEach((field) => {
      const message = validateField(field);

      if (message) {
        newErrors[field] = message;
      }
    });

    setErrors(newErrors);

    setTouched({
      fullName: true,
      dob: true,
      gender: true,
      address: true,
      idType: true,
      idNumber: true,
    });

    return newErrors;
  }

  /* =========================================================
     INPUT HANDLING
  ========================================================= */

  function setField(name, value) {
    setForm((prev) => ({
      ...prev,
      [name]: value,
    }));

    setTouched((prev) => ({
      ...prev,
      [name]: true,
    }));

    setError('');

    const message = validateField(name, value);

    setErrors((prev) => ({
      ...prev,
      [name]: message,
    }));
  }

  function handleBlur(name) {
    setTouched((prev) => ({
      ...prev,
      [name]: true,
    }));

    const message = validateField(name);

    setErrors((prev) => ({
      ...prev,
      [name]: message,
    }));
  }

  /* =========================================================
     ID TYPE CHANGE
  ========================================================= */

  function handleIdTypeChange(value) {
    setForm((prev) => ({
      ...prev,
      idType: value,
      idNumber: '',
    }));

    setTouched((prev) => ({
      ...prev,
      idType: true,
      idNumber: false,
    }));

    setErrors((prev) => ({
      ...prev,
      idType: '',
      idNumber: '',
    }));

    setError('');
  }

  /* =========================================================
     ID NUMBER FORMATTING
  ========================================================= */

  function handleIdNumberChange(value) {
    let cleaned = value.toUpperCase();

    if (form.idType === 'Aadhaar') {
      cleaned = cleaned
        .replace(/\D/g, '')
        .slice(0, 12);
    }

    if (form.idType === 'PAN') {
      cleaned = cleaned
        .replace(/[^A-Z0-9]/g, '')
        .slice(0, 10);
    }

    if (form.idType === 'Passport') {
      cleaned = cleaned
        .replace(/[^A-Z0-9]/g, '')
        .slice(0, 8);
    }

    if (form.idType === 'Voter ID') {
      cleaned = cleaned
        .replace(/[^A-Z0-9]/g, '')
        .slice(0, 10);
    }

    setField('idNumber', cleaned);
  }

  /* =========================================================
     SUBMIT
  ========================================================= */

  async function submit(e) {
    e.preventDefault();

    setError('');

    const validationErrors = validateAll();

    if (Object.keys(validationErrors).length > 0) {
      const firstInvalidField =
        Object.keys(validationErrors)[0];

      setTimeout(() => {
        fieldRefs[firstInvalidField]?.current?.focus();

        fieldRefs[firstInvalidField]?.current?.scrollIntoView({
          behavior: 'smooth',
          block: 'center',
        });
      }, 50);

      return;
    }

    setLoading(true);

    try {
      const payload = {
        ...form,
        fullName: form.fullName.trim(),
        address: form.address.trim(),
        idNumber: form.idNumber.trim().toUpperCase(),
      };

      await api.post(
        '/application/kyc',
        payload
      );

      await onAdvance();
    } catch (err) {
      setError(apiErrorMessage(err));
    } finally {
      setLoading(false);
    }
  }

  /* =========================================================
     DATE LIMIT
  ========================================================= */

  const today = new Date();

  const maxDob = new Date(
    today.getFullYear() - 18,
    today.getMonth(),
    today.getDate()
  )
    .toISOString()
    .split('T')[0];

  const minDob = new Date(
    today.getFullYear() - 100,
    today.getMonth(),
    today.getDate()
  )
    .toISOString()
    .split('T')[0];

  /* =========================================================
     ID PLACEHOLDER
  ========================================================= */

  function getIdPlaceholder() {
    switch (form.idType) {
      case 'Aadhaar':
        return 'Enter 12-digit Aadhaar number';

      case 'PAN':
        return 'ABCDE1234F';

      case 'Passport':
        return 'A1234567';

      case 'Voter ID':
        return 'ABC1234567';

      default:
        return 'Enter ID number';
    }
  }

  function getIdHint() {
    switch (form.idType) {
      case 'Aadhaar':
        return '12 digits';

      case 'PAN':
        return 'Example: ABCDE1234F';

      case 'Passport':
        return 'Example: A1234567';

      case 'Voter ID':
        return 'Example: ABC1234567';

      default:
        return '';
    }
  }

  /* =========================================================
     FIELD CLASS
  ========================================================= */

  function getFieldClass(name) {
    if (!touched[name]) {
      return inputClass;
    }

    if (errors[name]) {
      return `${inputClass} border-red-400 focus:border-red-500 focus:ring-2 focus:ring-red-100`;
    }

    if (form[name]) {
      return `${inputClass} border-emerald-400 focus:border-emerald-500 focus:ring-2 focus:ring-emerald-100`;
    }

    return inputClass;
  }

  function isValid(name) {
    return (
      touched[name] &&
      !errors[name] &&
      form[name]
    );
  }

  return (
    <Card className="p-6 sm:p-8">

      {/* =====================================================
          HEADER
      ===================================================== */}

      <div className="mb-8">
        <div className="flex items-start justify-between gap-4">

          <div>
            <div className="flex items-center gap-2 mb-2">
              <span className="text-[11px] uppercase tracking-[0.18em] font-bold text-amber-600">
                Step 3 of 8
              </span>

              <span className="text-[10px] px-2 py-0.5 rounded-full bg-amber-50 text-amber-700 border border-amber-100">
                Identity verification
              </span>
            </div>

            <h2 className="text-2xl sm:text-3xl font-bold text-slate-950">
              KYC details
            </h2>

            <p className="text-ink/60 text-sm mt-2 max-w-2xl">
              Provide your identity and address details exactly as they
              appear on your ID document.
            </p>
          </div>

          <div className="hidden sm:flex w-11 h-11 rounded-xl bg-slate-100 items-center justify-center text-lg">
            🪪
          </div>
        </div>

        <div className="mt-5 h-1.5 rounded-full bg-slate-100 overflow-hidden">
          <div className="h-full w-[37.5%] bg-amber-400 rounded-full" />
        </div>
      </div>

      {/* Quick KYC Presets */}
      <div className="mb-6 rounded-2xl border border-slate-200 bg-slate-50/70 p-4">
        <div className="flex items-center justify-between gap-2 mb-2">
          <p className="text-xs font-bold text-slate-800 flex items-center gap-1.5">
            <span>⚡</span> Quick Sample KYC Profiles
          </p>
          <span className="text-[10px] text-slate-500">Click to autofill sample identity data</span>
        </div>
        <div className="flex flex-wrap gap-2">
          {[
            {
              label: 'Rahul Sharma (Aadhaar)',
              fullName: 'Rahul Sharma',
              dob: '1992-05-14',
              gender: 'Male',
              address: 'Flat 402, Sunshine Heights, MG Road, Bengaluru, Karnataka 560001',
              idType: 'Aadhaar',
              idNumber: '987654321098',
            },
            {
              label: 'Priya Patel (PAN Card)',
              fullName: 'Priya Patel',
              dob: '1995-11-22',
              gender: 'Female',
              address: '12-B, Rose Villa, Park Street, Pune, Maharashtra 411001',
              idType: 'PAN',
              idNumber: 'ABCDE1234F',
            },
          ].map((sc) => (
            <button
              key={sc.label}
              type="button"
              onClick={() => {
                setForm({
                  fullName: sc.fullName,
                  dob: sc.dob,
                  gender: sc.gender,
                  address: sc.address,
                  idType: sc.idType,
                  idNumber: sc.idNumber,
                });
                setErrors({});
                setTouched({
                  fullName: true,
                  dob: true,
                  gender: true,
                  address: true,
                  idType: true,
                  idNumber: true,
                });
                setError('');
              }}
              className="inline-flex items-center gap-2 rounded-xl border border-slate-200 bg-white px-3 py-1.5 text-xs font-semibold text-slate-700 shadow-sm hover:border-amber-400 hover:text-slate-950 transition-all"
            >
              <span>{sc.label}</span>
            </button>
          ))}
        </div>
      </div>

      <form
        onSubmit={submit}
        noValidate
        className="grid sm:grid-cols-2 gap-x-6 gap-y-1"
      >

        {/* ===================================================
            FULL NAME
        =================================================== */}

        <Field
          label="Full name"
          hint="Enter your name exactly as shown on your ID"
        >
          <div className="relative">
            <input
              ref={fieldRefs.fullName}
              required
              type="text"
              maxLength={60}
              autoComplete="name"
              className={getFieldClass('fullName')}
              value={form.fullName}
              onChange={(e) =>
                setField(
                  'fullName',
                  e.target.value
                )
              }
              onBlur={() =>
                handleBlur('fullName')
              }
              placeholder="As per ID document"
            />

            {isValid('fullName') && (
              <span className="absolute right-3 top-1/2 -translate-y-1/2 text-emerald-500">
                ✓
              </span>
            )}
          </div>

          {touched.fullName &&
            errors.fullName && (
              <p className="text-xs text-red-500 mt-1.5">
                {errors.fullName}
              </p>
            )}
        </Field>

        {/* ===================================================
            DATE OF BIRTH
        =================================================== */}

        <Field
          label="Date of birth"
          hint="You must be at least 18 years old"
        >
          <div className="relative">
            <input
              ref={fieldRefs.dob}
              required
              type="date"
              min={minDob}
              max={maxDob}
              className={getFieldClass('dob')}
              value={form.dob}
              onChange={(e) =>
                setField(
                  'dob',
                  e.target.value
                )
              }
              onBlur={() =>
                handleBlur('dob')
              }
            />

            {isValid('dob') && (
              <span className="absolute right-3 top-1/2 -translate-y-1/2 text-emerald-500 pointer-events-none">
                ✓
              </span>
            )}
          </div>

          {touched.dob &&
            errors.dob && (
              <p className="text-xs text-red-500 mt-1.5">
                {errors.dob}
              </p>
            )}
        </Field>

        {/* ===================================================
            GENDER
        =================================================== */}

        <Field label="Gender">
          <div className="relative">
            <select
              ref={fieldRefs.gender}
              required
              className={getFieldClass('gender')}
              value={form.gender}
              onChange={(e) =>
                setField(
                  'gender',
                  e.target.value
                )
              }
              onBlur={() =>
                handleBlur('gender')
              }
            >
              <option value="">
                Select gender
              </option>

              <option value="Female">
                Female
              </option>

              <option value="Male">
                Male
              </option>

              <option value="Other">
                Other
              </option>

              <option value="Prefer not to say">
                Prefer not to say
              </option>
            </select>
          </div>

          {touched.gender &&
            errors.gender && (
              <p className="text-xs text-red-500 mt-1.5">
                {errors.gender}
              </p>
            )}
        </Field>

        {/* ===================================================
            ID TYPE
        =================================================== */}

        <Field
          label="ID type"
          hint="Choose the identity document you will provide"
        >
          <select
            ref={fieldRefs.idType}
            required
            className={getFieldClass('idType')}
            value={form.idType}
            onChange={(e) =>
              handleIdTypeChange(
                e.target.value
              )
            }
            onBlur={() =>
              handleBlur('idType')
            }
          >
            <option value="Aadhaar">
              Aadhaar
            </option>

            <option value="PAN">
              PAN
            </option>

            <option value="Passport">
              Passport
            </option>

            <option value="Voter ID">
              Voter ID
            </option>
          </select>

          {touched.idType &&
            errors.idType && (
              <p className="text-xs text-red-500 mt-1.5">
                {errors.idType}
              </p>
            )}
        </Field>

        {/* ===================================================
            ADDRESS
        =================================================== */}

        <div className="sm:col-span-2">
          <Field
            label="Current address"
            hint="Include house/street, city, state and PIN code"
          >
            <div className="relative">
              <textarea
                ref={fieldRefs.address}
                required
                rows={3}
                maxLength={250}
                autoComplete="street-address"
                className={getFieldClass('address')}
                value={form.address}
                onChange={(e) =>
                  setField(
                    'address',
                    e.target.value
                  )
                }
                onBlur={() =>
                  handleBlur('address')
                }
                placeholder="House / street, city, state, PIN"
              />
            </div>

            <div className="flex justify-between mt-1">
              {touched.address &&
              errors.address ? (
                <p className="text-xs text-red-500">
                  {errors.address}
                </p>
              ) : (
                <span />
              )}

              <span className="text-[10px] text-slate-400">
                {form.address.length}/250
              </span>
            </div>
          </Field>
        </div>

        {/* ===================================================
            ID NUMBER
        =================================================== */}

        <Field
          label={`${form.idType} number`}
          hint={getIdHint()}
        >
          <div className="relative">
            <input
              ref={fieldRefs.idNumber}
              required
              type="text"
              inputMode={
                form.idType === 'Aadhaar'
                  ? 'numeric'
                  : 'text'
              }
              maxLength={
                form.idType === 'Aadhaar'
                  ? 12
                  : form.idType === 'PAN'
                    ? 10
                    : form.idType === 'Passport'
                      ? 8
                      : 10
              }
              autoComplete="off"
              spellCheck="false"
              className={`${getFieldClass(
                'idNumber'
              )} uppercase`}
              value={form.idNumber}
              onChange={(e) =>
                handleIdNumberChange(
                  e.target.value
                )
              }
              onBlur={() =>
                handleBlur('idNumber')
              }
              placeholder={getIdPlaceholder()}
            />

            {isValid('idNumber') && (
              <span className="absolute right-3 top-1/2 -translate-y-1/2 text-emerald-500">
                ✓
              </span>
            )}
          </div>

          {touched.idNumber &&
            errors.idNumber && (
              <p className="text-xs text-red-500 mt-1.5">
                {errors.idNumber}
              </p>
            )}
        </Field>

        {/* ===================================================
            ID DOCUMENT
        =================================================== */}

        <Field
          label="ID document"
          hint="Optional • JPG, PNG or PDF"
        >
          <input
            type="file"
            accept="image/jpeg,image/png,application/pdf"
            className="block w-full text-sm text-slate-500 file:mr-4 file:rounded-lg file:border-0 file:bg-slate-100 file:px-4 file:py-2.5 file:text-sm file:font-semibold file:text-slate-700 hover:file:bg-slate-200 cursor-pointer"
          />
        </Field>

        {/* ===================================================
            SECURITY NOTE
        =================================================== */}

        <div className="sm:col-span-2 mt-5">
          <div className="rounded-xl border border-slate-200 bg-slate-50 p-4 flex gap-3">
            <div className="text-lg">
              🔒
            </div>

            <div>
              <p className="text-sm font-semibold text-slate-800">
                Your information is protected
              </p>

              <p className="text-xs text-slate-500 mt-1 leading-relaxed">
                Please make sure the information you provide is accurate.
                Identity checks in this demonstration are simulated.
              </p>
            </div>
          </div>
        </div>

        {/* ===================================================
            SUBMIT
        =================================================== */}

        <div className="sm:col-span-2 mt-6 flex justify-end">
          <Button
            type="submit"
            variant="gold"
            disabled={loading}
            className="min-w-[220px]"
          >
            {loading
              ? 'Saving…'
              : 'Continue to eligibility check →'}
          </Button>
        </div>

      </form>
    </Card>
  );
}