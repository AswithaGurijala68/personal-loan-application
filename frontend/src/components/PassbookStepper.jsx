const STEPS = [
  { key: 'verification', label: 'Verify identity', short: 'Identity' },
  { key: 'kyc', label: 'KYC details', short: 'KYC' },
  { key: 'eligibility', label: 'Check eligibility', short: 'Eligibility' },
  { key: 'emi', label: 'Choose EMI term', short: 'Loan terms' },
  { key: 'bank', label: 'Add bank account', short: 'Bank account' },
  { key: 'declaration', label: 'Declaration', short: 'Declaration' },
  { key: 'selfie', label: 'Photo verification', short: 'Selfie' },
  { key: 'review', label: 'Admin review', short: 'Review' },
];

export default function PassbookStepper({ currentStage }) {
  const currentIndex = STEPS.findIndex((s) => s.key === currentStage);
  const progress = currentIndex < 0 ? 0 : Math.round(((currentIndex + 1) / STEPS.length) * 100);

  return (
    <aside className="lg:sticky lg:top-[96px] h-fit">
      <div className="bg-slate-950 rounded-2xl p-5 sm:p-6 text-white shadow-xl shadow-slate-900/10">
        <div className="flex items-start justify-between gap-3 mb-5">
          <div>
            <p className="text-[10px] uppercase tracking-[0.18em] text-amber-400 font-bold">Loan application</p>
            <p className="font-mono text-xs text-white/40 mt-1">EZF-{new Date().getFullYear()}-DRAFT</p>
          </div>
          <div className="text-right"><p className="text-xl font-bold">{progress}%</p><p className="text-[10px] text-white/40">complete</p></div>
        </div>
        <div className="h-1.5 bg-white/10 rounded-full overflow-hidden mb-7"><div className="h-full bg-amber-400 rounded-full transition-all duration-500" style={{ width: `${progress}%` }} /></div>

        <ol className="relative">
          {STEPS.map((step, i) => {
            const done = currentIndex > i;
            const active = i === currentIndex;
            return (
              <li key={step.key} className="relative pl-10 pb-5 last:pb-0">
                {i < STEPS.length - 1 && <span className={`absolute left-[13px] top-7 w-px h-[calc(100%-12px)] ${done ? 'bg-amber-400' : 'bg-white/10'}`} />}
                <span className={`absolute left-0 top-0 w-7 h-7 rounded-full flex items-center justify-center text-[11px] font-bold border ${active ? 'bg-amber-400 border-amber-400 text-slate-950 shadow-[0_0_0_5px_rgba(251,191,36,.08)]' : done ? 'bg-transparent border-amber-400 text-amber-400' : 'bg-white/5 border-white/15 text-white/35'}`}>
                  {done ? '✓' : i + 1}
                </span>
                <p className={`text-sm font-semibold leading-7 ${active ? 'text-white' : done ? 'text-white/70' : 'text-white/35'}`}>{step.label}</p>
                {active && <p className="text-[11px] text-amber-400/80 -mt-1">Current step</p>}
              </li>
            );
          })}
        </ol>
      </div>
      <div className="hidden lg:block mt-4 rounded-2xl border border-slate-200 bg-white p-4 text-xs text-slate-500">
        <p className="font-semibold text-slate-700 mb-1">Need help?</p>
        <p>Complete each step to move your application forward. You can safely review your details before submitting.</p>
      </div>
    </aside>
  );
}
