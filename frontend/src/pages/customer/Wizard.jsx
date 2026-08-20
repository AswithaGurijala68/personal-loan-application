import { useEffect, useState, useCallback } from 'react';
import api from '../../lib/api';
import { useAuth } from '../../context/AuthContext';
import PassbookStepper from '../../components/PassbookStepper';
import { StageBadge } from '../../components/ui';
import VerifyStep from './steps/VerifyStep';
import KycStep from './steps/KycStep';
import EligibilityStep from './steps/EligibilityStep';
import EmiStep from './steps/EmiStep';
import BankStep from './steps/BankStep';
import DeclarationStep from './steps/DeclarationStep';
import SelfieStep from './steps/SelfieStep';
import StatusStep from './steps/StatusStep';

function computeStep(user, appData) {
  if (!user?.emailVerified || !user?.phoneVerified) return 'verification';
  if (!appData?.kyc) return 'kyc';
  if (!appData?.eligibility) return 'eligibility';
  if (appData.eligibility.result === 'Not Eligible') return 'eligibility';
  if (!appData?.emi) return 'emi';
  if (!appData?.bank) return 'bank';
  if (!appData?.declaration?.accepted) return 'declaration';
  if (!appData?.selfie || appData.selfie.review_status === 'rejected') return 'selfie';
  return 'status';
}

export default function Wizard() {
  const { user, refresh } = useAuth();
  const [appData, setAppData] = useState(null);
  const [loading, setLoading] = useState(true);

  const load = useCallback(async () => {
    const { data } = await api.get('/application');
    setAppData(data);
    setLoading(false);
  }, []);

  useEffect(() => { load(); }, [load]);

  async function onAdvance() {
    await Promise.all([refresh(), load()]);
  }

  if (loading) {
    return <div className="max-w-6xl mx-auto px-6 py-20 text-center text-ink/50">Loading your application…</div>;
  }

  const step = computeStep(user, appData);
  const stageForStepper = step === 'status' ? (appData?.application?.stage || 'review') : step;

  // Helper to format a clean user display name without showing raw email addresses
  const getDisplayName = () => {
    if (appData?.kyc?.full_name?.trim()) {
      return appData.kyc.full_name.trim().split(/\s+/)[0];
    }
    if (user?.name?.trim()) {
      return user.name.trim().split(/\s+/)[0];
    }
    if (user?.email && user.email.includes('@')) {
      const username = user.email.split('@')[0];
      const cleaned = username
        .replace(/[0-9]/g, '')
        .split(/[._-]+/)
        .filter(Boolean)
        .map((part) => part.charAt(0).toUpperCase() + part.slice(1).toLowerCase())
        .join(' ');
      if (cleaned.trim()) {
        return cleaned.split(' ')[0];
      }
    }
    return 'Applicant';
  };

  const displayName = getDisplayName();
  const applicationStatus = appData?.application?.status || 'in_progress';

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-7 sm:py-10">
      <div className="mb-7 rounded-2xl border border-slate-200 bg-white p-5 sm:p-7 shadow-[0_8px_30px_rgba(15,23,42,0.04)]">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-5">
          <div>
            <p className="text-[11px] uppercase tracking-[0.18em] font-bold text-amber-600 mb-1.5">Personal loan application</p>
            <h1 className="text-2xl sm:text-3xl font-bold text-slate-950">Welcome, {displayName}</h1>
            <p className="text-sm text-slate-500 mt-1">Complete the guided application below. Your information is saved securely at each stage.</p>
          </div>
          <div className="flex items-center gap-3">
            <div className="hidden sm:block text-right"><p className="text-[10px] uppercase tracking-wider text-slate-400">Application ID</p><p className="font-mono text-xs text-slate-600">EZF-{new Date().getFullYear()}-DRAFT</p></div>
            <StageBadge status={applicationStatus} />
          </div>
        </div>
      </div>

      <div className="grid lg:grid-cols-[280px_minmax(0,1fr)] gap-7 items-start">
        <PassbookStepper currentStage={stageForStepper} />
        <div className="min-w-0">
        {step === 'verification' && <VerifyStep user={user} onAdvance={onAdvance} />}
        {step === 'kyc' && <KycStep onAdvance={onAdvance} />}
        {step === 'eligibility' && <EligibilityStep appData={appData} onAdvance={onAdvance} />}
        {step === 'emi' && <EmiStep onAdvance={onAdvance} eligibility={appData?.eligibility} />}
        {step === 'bank' && <BankStep onAdvance={onAdvance} />}
        {step === 'declaration' && <DeclarationStep onAdvance={onAdvance} emi={appData?.emi} />}
        {step === 'selfie' && <SelfieStep onAdvance={onAdvance} />}
        {step === 'status' && <StatusStep appData={appData} />}
        </div>
      </div>
    </div>
  );
}
