export function Button({ children, variant = 'primary', className = '', ...props }) {
  const base = 'inline-flex items-center justify-center gap-2 rounded-xl px-5 py-3 text-sm font-semibold transition-all duration-200 disabled:opacity-50 disabled:cursor-not-allowed disabled:shadow-none focus:outline-none focus:ring-2 focus:ring-offset-2';
  const variants = {
    primary: 'bg-slate-950 text-white hover:bg-slate-800 shadow-sm hover:shadow-md focus:ring-slate-400',
    gold: 'bg-blue-600 text-white hover:bg-blue-700 shadow-sm hover:shadow-md focus:ring-blue-500',
    brand: 'bg-blue-600 text-white hover:bg-blue-700 shadow-sm hover:shadow-md focus:ring-blue-500',
    outline: 'border border-slate-300 bg-white text-slate-800 hover:bg-slate-50 hover:border-slate-400 shadow-sm focus:ring-blue-500',
    ghost: 'text-slate-600 hover:bg-slate-100 hover:text-slate-950 focus:ring-slate-300',
    danger: 'bg-rose-600 text-white hover:bg-rose-700 shadow-sm hover:shadow-md focus:ring-rose-300',
  };
  return <button className={`${base} ${variants[variant] || variants.primary} ${className}`} {...props}>{children}</button>;
}

export function Field({ label, children, hint, error }) {
  return (
    <label className="block mb-5">
      <span className="block text-sm font-semibold text-slate-700 mb-2">{label}</span>
      {children}
      {hint && !error && <span className="block text-xs text-slate-400 mt-1.5">{hint}</span>}
      {error && <span className="block text-xs text-rose-600 mt-1.5">{error}</span>}
    </label>
  );
}

export const inputClass =
  'w-full rounded-xl border border-slate-200 bg-white px-4 py-3 text-sm text-slate-900 placeholder:text-slate-400 shadow-sm transition-all focus:outline-none focus:ring-4 focus:ring-blue-100 focus:border-blue-600';

export function Card({ children, className = '' }) {
  return <div className={`bg-white rounded-2xl border border-slate-200/90 shadow-[0_4px_20px_rgba(15,23,42,0.04)] ${className}`}>{children}</div>;
}

export function Alert({ type = 'error', children }) {
  if (!children) return null;
  const styles = {
    error: 'bg-rose-50 text-rose-700 border-rose-200',
    success: 'bg-emerald-50 text-emerald-700 border-emerald-200',
    info: 'bg-slate-50 text-slate-700 border-slate-200',
  };
  return <div className={`rounded-xl border px-4 py-3 text-sm mb-5 ${styles[type]}`}>{children}</div>;
}

export function StageBadge({ status }) {
  const map = {
    in_progress: { label: 'In progress', cls: 'bg-slate-100 text-slate-700 ring-slate-200' },
    waiting_review: { label: 'Pending review', cls: 'bg-amber-50 text-amber-800 ring-amber-200' },
    approved: { label: 'Approved', cls: 'bg-emerald-50 text-emerald-800 ring-emerald-200' },
    rejected: { label: 'Rejected', cls: 'bg-rose-50 text-rose-800 ring-rose-200' },
    disbursed: { label: 'Disbursed', cls: 'bg-blue-50 text-blue-800 ring-blue-200' },
  };
  const s = map[status] || map.in_progress;
  return <span className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-bold ring-1 ${s.cls}`}><span className="w-1.5 h-1.5 rounded-full bg-current" />{s.label}</span>;
}

export function SectionHeader({ eyebrow, title, description, action }) {
  return (
    <div className="flex items-start justify-between gap-4 mb-6">
      <div>
        {eyebrow && <p className="text-[11px] uppercase tracking-[0.18em] font-bold text-blue-700 mb-1.5">{eyebrow}</p>}
        <h2 className="text-xl sm:text-2xl font-bold text-slate-950">{title}</h2>
        {description && <p className="text-sm text-slate-500 mt-1">{description}</p>}
      </div>
      {action}
    </div>
  );
}
