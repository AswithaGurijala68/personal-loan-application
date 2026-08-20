import { useState, useMemo } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';

export default function HomePage() {
  const { user } = useAuth();
  const navigate = useNavigate();

  // Simple EMI Calculator State
  const [loanAmount, setLoanAmount] = useState(150000);
  const [tenureMonths, setTenureMonths] = useState(12);
  const interestRatePerYear = 12; // 12% p.a.

  // FAQ Accordion State
  const [openFaq, setOpenFaq] = useState(null);

  // EMI Calculation: E = P * r * (1 + r)^n / ((1 + r)^n - 1)
  const { emi, totalInterest, totalAmount } = useMemo(() => {
    const monthlyRate = interestRatePerYear / 12 / 100;
    const p = loanAmount;
    const n = tenureMonths;
    const emiValue = Math.round(
      (p * monthlyRate * Math.pow(1 + monthlyRate, n)) / (Math.pow(1 + monthlyRate, n) - 1)
    );
    const totalPayable = emiValue * n;
    const interest = totalPayable - p;
    return {
      emi: isNaN(emiValue) ? 0 : emiValue,
      totalInterest: isNaN(interest) ? 0 : interest,
      totalAmount: isNaN(totalPayable) ? 0 : totalPayable,
    };
  }, [loanAmount, tenureMonths]);

  function handleApplyClick() {
    if (user) {
      navigate('/apply');
    } else {
      navigate('/login');
    }
  }

  const faqs = [
    {
      q: 'How much loan amount can I borrow?',
      a: 'You can apply for personal loans starting from ₹10,000 up to ₹5,00,000 with flexible tenures from 3 to 36 months.',
    },
    {
      q: 'What documents are required for application?',
      a: 'We require only your PAN number, Aadhaar (or DigiLocker verification), and Bank Account details for instant auto-verification.',
    },
    {
      q: 'How long does the approval and disbursement take?',
      a: 'Approval is typically instant through our automated scoring system. Disbursement is executed directly to your bank account within a few hours.',
    },
    {
      q: 'Are there any hidden fees?',
      a: 'None! We believe in 100% transparency. All interest rates, processing fees, and EMI schedules are clearly displayed before you sign.',
    },
  ];

  return (
    <div className="bg-slate-50 min-h-screen">
      {/* HERO SECTION */}
      <section className="relative overflow-hidden pt-12 pb-20 lg:pt-20 lg:pb-28 border-b border-slate-200/80 bg-white">
        <div className="absolute top-0 right-1/4 w-96 h-96 bg-blue-100/50 rounded-full blur-3xl -z-10 pointer-events-none" />
        <div className="absolute bottom-0 left-1/4 w-96 h-96 bg-amber-100/40 rounded-full blur-3xl -z-10 pointer-events-none" />

        <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 text-center">
          {/* Tag */}
          <div className="inline-flex items-center gap-2 rounded-full border border-blue-200/80 bg-blue-50/80 px-4 py-1.5 text-xs font-semibold text-blue-700 mb-6 shadow-sm">
            <span className="w-2 h-2 rounded-full bg-blue-600 animate-pulse" />
            100% Paperless & Instant Personal Loans
          </div>

          {/* Heading */}
          <h1 className="text-4xl sm:text-5xl lg:text-6xl font-bold tracking-tight text-slate-950 max-w-3xl mx-auto leading-[1.15]">
            Fast, Simple Loans{' '}
            <span className="text-blue-600">Without the Hassle.</span>
          </h1>

          {/* Subheading */}
          <p className="mt-5 text-base sm:text-lg text-slate-600 max-w-2xl mx-auto leading-relaxed">
            Get instant loan approvals up to ₹5,00,000 with transparent interest rates, zero paperwork, and flexible EMIs tailored to your needs.
          </p>

          {/* Call to Actions */}
          <div className="mt-8 flex flex-col sm:flex-row items-center justify-center gap-4">
            <button
              onClick={handleApplyClick}
              className="w-full sm:w-auto px-8 py-3.5 bg-blue-600 hover:bg-blue-700 text-white font-semibold rounded-xl shadow-md hover:shadow-lg transition-all duration-200 text-sm flex items-center justify-center gap-2"
            >
              {user ? 'Continue Application →' : 'Apply Now — It’s Free →'}
            </button>
            <a
              href="#calculator"
              className="w-full sm:w-auto px-7 py-3.5 bg-slate-100 hover:bg-slate-200 text-slate-800 font-semibold rounded-xl transition-all duration-200 text-sm flex items-center justify-center"
            >
              Calculate EMI
            </a>
          </div>

          {/* Highlights Row */}
          <div className="mt-12 pt-10 border-t border-slate-100 grid grid-cols-2 md:grid-cols-4 gap-6 max-w-3xl mx-auto text-left">
            <div>
              <p className="text-2xl font-bold text-slate-900">₹5 Lakhs</p>
              <p className="text-xs text-slate-500 mt-0.5">Maximum Loan Limit</p>
            </div>
            <div>
              <p className="text-2xl font-bold text-slate-900">12% p.a.</p>
              <p className="text-xs text-slate-500 mt-0.5">Starting Interest Rate</p>
            </div>
            <div>
              <p className="text-2xl font-bold text-slate-900">5 Mins</p>
              <p className="text-xs text-slate-500 mt-0.5">Instant Eligibility Check</p>
            </div>
            <div>
              <p className="text-2xl font-bold text-slate-900">100%</p>
              <p className="text-xs text-slate-500 mt-0.5">Digital & Paperless</p>
            </div>
          </div>
        </div>
      </section>

      {/* HOW IT WORKS (3 SIMPLE STEPS) */}
      <section id="how-it-works" className="py-16 sm:py-24 max-w-6xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="text-center mb-14">
          <p className="text-xs font-bold uppercase tracking-widest text-blue-600 mb-2">Simple 3-Step Process</p>
          <h2 className="text-3xl sm:text-4xl font-bold text-slate-950">How It Works</h2>
          <p className="text-sm sm:text-base text-slate-500 mt-2 max-w-lg mx-auto">
            Get your loan approved and disbursed in 3 easy, transparent steps.
          </p>
        </div>

        <div className="grid md:grid-cols-3 gap-8">
          {/* Step 1 */}
          <div className="bg-white rounded-2xl p-7 border border-slate-200/90 shadow-sm hover:shadow-md transition-shadow relative">
            <div className="w-12 h-12 rounded-xl bg-blue-50 text-blue-600 flex items-center justify-center font-bold text-lg mb-5">
              1
            </div>
            <h3 className="text-lg font-bold text-slate-900 mb-2">Check Eligibility</h3>
            <p className="text-sm text-slate-600 leading-relaxed">
              Enter your basic PAN and income details. Our system instantly verifies your pre-approved limit.
            </p>
          </div>

          {/* Step 2 */}
          <div className="bg-white rounded-2xl p-7 border border-slate-200/90 shadow-sm hover:shadow-md transition-shadow relative">
            <div className="w-12 h-12 rounded-xl bg-amber-50 text-amber-600 flex items-center justify-center font-bold text-lg mb-5">
              2
            </div>
            <h3 className="text-lg font-bold text-slate-900 mb-2">Choose Your EMI</h3>
            <p className="text-sm text-slate-600 leading-relaxed">
              Select your preferred loan amount and repayment tenure with transparent EMI schedules.
            </p>
          </div>

          {/* Step 3 */}
          <div className="bg-white rounded-2xl p-7 border border-slate-200/90 shadow-sm hover:shadow-md transition-shadow relative">
            <div className="w-12 h-12 rounded-xl bg-emerald-50 text-emerald-600 flex items-center justify-center font-bold text-lg mb-5">
              3
            </div>
            <h3 className="text-lg font-bold text-slate-900 mb-2">Instant Disbursal</h3>
            <p className="text-sm text-slate-600 leading-relaxed">
              Quick digital verification and agreement sign-off. Funds are transferred directly to your bank account.
            </p>
          </div>
        </div>
      </section>

      {/* EMI CALCULATOR SECTION */}
      <section id="calculator" className="py-16 bg-white border-y border-slate-200/80">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="text-center mb-12">
            <p className="text-xs font-bold uppercase tracking-widest text-blue-600 mb-2">Loan EMI Calculator</p>
            <h2 className="text-3xl sm:text-4xl font-bold text-slate-950">Plan Your Monthly EMI</h2>
            <p className="text-sm text-slate-500 mt-2 max-w-md mx-auto">
              Use our interactive calculator to estimate your monthly installments before applying.
            </p>
          </div>

          <div className="grid lg:grid-cols-12 gap-8 items-center max-w-5xl mx-auto">
            {/* Sliders Box */}
            <div className="lg:col-span-7 bg-slate-50 rounded-2xl p-6 sm:p-8 border border-slate-200">
              {/* Amount Slider */}
              <div className="mb-8">
                <div className="flex justify-between items-center mb-3">
                  <label className="text-sm font-semibold text-slate-700">Loan Amount</label>
                  <span className="text-lg font-bold text-blue-600 font-mono">
                    ₹{loanAmount.toLocaleString('en-IN')}
                  </span>
                </div>
                <input
                  type="range"
                  min="10000"
                  max="500000"
                  step="5000"
                  value={loanAmount}
                  onChange={(e) => setLoanAmount(Number(e.target.value))}
                  className="w-full h-2 bg-slate-200 rounded-lg appearance-none cursor-pointer accent-blue-600"
                />
                <div className="flex justify-between text-[11px] text-slate-400 mt-1.5">
                  <span>₹10,000</span>
                  <span>₹2,50,000</span>
                  <span>₹5,00,000</span>
                </div>
              </div>

              {/* Tenure Slider */}
              <div className="mb-8">
                <div className="flex justify-between items-center mb-3">
                  <label className="text-sm font-semibold text-slate-700">Tenure (Months)</label>
                  <span className="text-lg font-bold text-blue-600 font-mono">
                    {tenureMonths} Months
                  </span>
                </div>
                <input
                  type="range"
                  min="3"
                  max="36"
                  step="1"
                  value={tenureMonths}
                  onChange={(e) => setTenureMonths(Number(e.target.value))}
                  className="w-full h-2 bg-slate-200 rounded-lg appearance-none cursor-pointer accent-blue-600"
                />
                <div className="flex justify-between text-[11px] text-slate-400 mt-1.5">
                  <span>3 Months</span>
                  <span>18 Months</span>
                  <span>36 Months</span>
                </div>
              </div>

              {/* Rate info */}
              <div className="flex items-center justify-between text-xs text-slate-500 pt-4 border-t border-slate-200">
                <span>Interest Rate: <strong>12% p.a. (Fixed)</strong></span>
                <span>Processing Fee: <strong>Zero Hidden Fees</strong></span>
              </div>
            </div>

            {/* Results Summary Box */}
            <div className="lg:col-span-5 bg-gradient-to-br from-slate-900 to-slate-950 text-white rounded-2xl p-6 sm:p-8 shadow-xl flex flex-col justify-between">
              <div>
                <p className="text-xs uppercase tracking-wider text-slate-400 font-semibold mb-1">
                  Estimated Monthly EMI
                </p>
                <p className="text-4xl sm:text-5xl font-bold text-amber-400 font-mono tracking-tight my-3">
                  ₹{emi.toLocaleString('en-IN')}
                </p>
                <p className="text-xs text-slate-400">per month for {tenureMonths} months</p>

                <div className="mt-6 pt-6 border-t border-slate-800 space-y-3 text-sm">
                  <div className="flex justify-between text-slate-300">
                    <span>Principal Amount</span>
                    <span className="font-semibold text-white font-mono">₹{loanAmount.toLocaleString('en-IN')}</span>
                  </div>
                  <div className="flex justify-between text-slate-300">
                    <span>Total Interest</span>
                    <span className="font-semibold text-white font-mono">₹{totalInterest.toLocaleString('en-IN')}</span>
                  </div>
                  <div className="flex justify-between text-slate-300 pt-2 border-t border-slate-800">
                    <span className="font-semibold text-white">Total Repayment</span>
                    <span className="font-bold text-amber-400 font-mono">₹{totalAmount.toLocaleString('en-IN')}</span>
                  </div>
                </div>
              </div>

              <button
                onClick={handleApplyClick}
                className="mt-8 w-full py-3.5 bg-blue-600 hover:bg-blue-500 text-white font-semibold rounded-xl shadow-md transition-colors text-sm"
              >
                Apply for ₹{loanAmount.toLocaleString('en-IN')} →
              </button>
            </div>
          </div>
        </div>
      </section>

      {/* WHY CHOOSE EZFINANZ */}
      <section id="features" className="py-16 sm:py-24 max-w-6xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="text-center mb-14">
          <p className="text-xs font-bold uppercase tracking-widest text-blue-600 mb-2">Key Advantages</p>
          <h2 className="text-3xl sm:text-4xl font-bold text-slate-950">Why Choose EZFINANZ?</h2>
          <p className="text-sm sm:text-base text-slate-500 mt-2 max-w-md mx-auto">
            Built to provide a smooth, transparent, and respectful borrowing experience.
          </p>
        </div>

        <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-6">
          <div className="bg-white p-6 rounded-2xl border border-slate-200/90 shadow-sm">
            <div className="w-10 h-10 rounded-xl bg-blue-100 text-blue-600 flex items-center justify-center text-xl mb-4">
              ⚡
            </div>
            <h3 className="font-bold text-slate-900 mb-1.5">Instant Decision</h3>
            <p className="text-xs text-slate-500 leading-relaxed">
              No waiting for days. Get pre-qualified approval within 5 minutes.
            </p>
          </div>

          <div className="bg-white p-6 rounded-2xl border border-slate-200/90 shadow-sm">
            <div className="w-10 h-10 rounded-xl bg-emerald-100 text-emerald-600 flex items-center justify-center text-xl mb-4">
              🔒
            </div>
            <h3 className="font-bold text-slate-900 mb-1.5">Bank-Grade Security</h3>
            <p className="text-xs text-slate-500 leading-relaxed">
              Your financial data and KYC documents are encrypted and fully protected.
            </p>
          </div>

          <div className="bg-white p-6 rounded-2xl border border-slate-200/90 shadow-sm">
            <div className="w-10 h-10 rounded-xl bg-amber-100 text-amber-600 flex items-center justify-center text-xl mb-4">
              ✨
            </div>
            <h3 className="font-bold text-slate-900 mb-1.5">Zero Paperwork</h3>
            <p className="text-xs text-slate-500 leading-relaxed">
              Complete your KYC and bank verification entirely from your mobile or PC.
            </p>
          </div>

          <div className="bg-white p-6 rounded-2xl border border-slate-200/90 shadow-sm">
            <div className="w-10 h-10 rounded-xl bg-purple-100 text-purple-600 flex items-center justify-center text-xl mb-4">
              💳
            </div>
            <h3 className="font-bold text-slate-900 mb-1.5">Flexible Repayment</h3>
            <p className="text-xs text-slate-500 leading-relaxed">
              Choose comfortable tenures from 3 to 36 months to fit your monthly budget.
            </p>
          </div>
        </div>
      </section>

      {/* FAQ SECTION */}
      <section id="faq" className="py-16 bg-white border-t border-slate-200/80">
        <div className="max-w-3xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="text-center mb-12">
            <p className="text-xs font-bold uppercase tracking-widest text-blue-600 mb-2">Got Questions?</p>
            <h2 className="text-3xl font-bold text-slate-950">Frequently Asked Questions</h2>
          </div>

          <div className="space-y-4">
            {faqs.map((faq, index) => {
              const isOpen = openFaq === index;
              return (
                <div
                  key={faq.q}
                  className="rounded-xl border border-slate-200 bg-slate-50/60 overflow-hidden transition-colors"
                >
                  <button
                    onClick={() => setOpenFaq(isOpen ? null : index)}
                    className="w-full px-5 py-4 text-left font-semibold text-slate-900 flex justify-between items-center text-sm sm:text-base focus:outline-none"
                  >
                    <span>{faq.q}</span>
                    <span className="text-slate-400 font-bold text-lg ml-2">
                      {isOpen ? '−' : '+'}
                    </span>
                  </button>
                  {isOpen && (
                    <div className="px-5 pb-4 text-sm text-slate-600 leading-relaxed border-t border-slate-200/60 pt-3">
                      {faq.a}
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </div>
      </section>

      {/* BOTTOM CTA BANNER */}
      <section className="py-16 bg-slate-950 text-white text-center">
        <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8">
          <h2 className="text-3xl sm:text-4xl font-bold tracking-tight mb-4">
            Ready to get your loan approved?
          </h2>
          <p className="text-slate-400 text-sm sm:text-base max-w-xl mx-auto mb-8">
            Experience an easy, transparent loan process with instant decisions and direct disbursement.
          </p>
          <button
            onClick={handleApplyClick}
            className="px-8 py-3.5 bg-amber-400 hover:bg-amber-300 text-slate-950 font-bold rounded-xl shadow-lg transition-colors text-sm"
          >
            {user ? 'Go to My Application →' : 'Start Application Now →'}
          </button>
        </div>
      </section>

      {/* SIMPLE FOOTER */}
      <footer className="py-8 bg-slate-900 text-slate-400 text-xs text-center border-t border-slate-800">
        <div className="max-w-6xl mx-auto px-4 flex flex-col sm:flex-row items-center justify-between gap-4">
          <div className="flex items-center gap-2">
            <span className="w-6 h-6 rounded bg-blue-600 text-white font-bold flex items-center justify-center text-xs">E</span>
            <span className="font-bold text-white">EZFINANZ</span>
            <span>— Personal Finance</span>
          </div>
          <div>
            © {new Date().getFullYear()} EZFINANZ. All rights reserved. Secure & Compliant.
          </div>
        </div>
      </footer>
    </div>
  );
}
