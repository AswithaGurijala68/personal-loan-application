/**
 * Loan calculation engine & Eligibility evaluation.
 *
 * Conventions used (aligned with NBFC / Digital Lending standards):
 * - `loanAmount` is the sanctioned/requested principal. EMI is computed on this full principal.
 * - `processingFee` is 2% of the loan amount, charged upfront.
 * - `gstOnFee` is GST (18%) applied on the processing fee.
 * - `otherCharges` is a flat documentation/admin charge (₹236).
 * - `totalCharges` = processingFee + gstOnFee + otherCharges
 * - `netDisbursement` = loanAmount - totalCharges
 *   (fees are deducted upfront from the disbursed funds, while EMI amortizes the sanctioned principal).
 * - `irr` (Internal Rate of Return, annualized) is solved numerically using the Newton-Raphson method
 *   from the lender's cash-flow perspective: outflow = netDisbursement at t=0, inflow = EMI at t=1..n.
 */

export function getInterestRateForTenure(tenureMonths) {
  if (tenureMonths <= 6) return 12.0;
  if (tenureMonths <= 12) return 13.5;
  if (tenureMonths <= 18) return 14.5;
  if (tenureMonths <= 24) return 15.5;
  return 16.5; // 30-36 months
}

export function calculateEmi(principal, annualRatePercent, tenureMonths) {
  if (principal <= 0 || tenureMonths <= 0) return 0;
  const r = annualRatePercent / 12 / 100;
  if (r === 0) return principal / tenureMonths;
  const factor = Math.pow(1 + r, tenureMonths);
  return (principal * r * factor) / (factor - 1);
}

// Newton-Raphson solve for monthly IRR given a net disbursement and a flat EMI stream.
export function solveMonthlyIrr(netDisbursement, emi, tenureMonths) {
  if (netDisbursement <= 0 || emi <= 0 || tenureMonths <= 0) return 0;
  const npv = (rate) => {
    let total = -netDisbursement;
    for (let t = 1; t <= tenureMonths; t++) {
      total += emi / Math.pow(1 + rate, t);
    }
    return total;
  };
  const dnpv = (rate) => {
    let total = 0;
    for (let t = 1; t <= tenureMonths; t++) {
      total += (-t * emi) / Math.pow(1 + rate, t + 1);
    }
    return total;
  };

  let rate = 0.02; // initial guess: 2% monthly
  for (let i = 0; i < 100; i++) {
    const f = npv(rate);
    const fPrime = dnpv(rate);
    if (Math.abs(fPrime) < 1e-12) break;
    const next = rate - f / fPrime;
    if (!isFinite(next)) break;
    if (Math.abs(next - rate) < 1e-9) {
      rate = next;
      break;
    }
    rate = next;
  }
  return Math.max(0, rate);
}

export function generateAmortizationSchedule(principal, annualRatePercent, tenureMonths) {
  const schedule = [];
  const r = annualRatePercent / 12 / 100;
  const emi = calculateEmi(principal, annualRatePercent, tenureMonths);
  let balance = principal;

  for (let month = 1; month <= tenureMonths; month++) {
    const interest = balance * r;
    const principalPaid = Math.min(balance, emi - interest);
    balance = Math.max(0, balance - principalPaid);

    schedule.push({
      month,
      emi: round2(emi),
      principalPaid: round2(principalPaid),
      interestPaid: round2(interest),
      remainingBalance: round2(balance),
    });
  }
  return schedule;
}

export function computeFullLoanTerms({ loanAmount, tenureMonths, annualInterestRate }) {
  const processingFeeRate = 0.02; // 2% of loan amount
  const gstRate = 0.18; // 18% GST on processing fee
  const otherCharges = 236; // flat documentation/stamp charge

  const processingFee = round2(loanAmount * processingFeeRate);
  const gstOnFee = round2(processingFee * gstRate);
  const totalCharges = round2(processingFee + gstOnFee + otherCharges);
  const netDisbursement = round2(loanAmount - totalCharges);

  const emi = round2(calculateEmi(loanAmount, annualInterestRate, tenureMonths));
  const totalRepayment = round2(emi * tenureMonths);
  const totalInterest = round2(totalRepayment - loanAmount);

  const monthlyIrr = solveMonthlyIrr(netDisbursement, emi, tenureMonths);
  const annualIrr = round2((Math.pow(1 + monthlyIrr, 12) - 1) * 100);

  return {
    loanAmount,
    tenureMonths,
    annualInterestRate,
    processingFee,
    gstOnFee,
    otherCharges,
    totalCharges,
    finalPrincipal: loanAmount,
    netDisbursement,
    emi,
    totalRepayment,
    totalInterest,
    irr: annualIrr,
    schedule: generateAmortizationSchedule(loanAmount, annualInterestRate, tenureMonths),
  };
}

export function round2(n) {
  return Math.round((Number(n) + Number.EPSILON) * 100) / 100;
}

/**
 * Eligibility Engine:
 * - Supports both Monthly Income and Annual Income.
 * - Debt-to-Income (DTI) ratio = ((existing monthly debts + estimated new EMI) / monthly income) * 100.
 * - Credit score bands:
 *    >= 750: Excellent
 *    650 - 749: Good
 *    550 - 649: Fair
 *    < 550: Poor
 * - Max loan capping relative to annual income (up to 5x annual income).
 * - Decision: 'Eligible' | 'Partially Eligible' | 'Not Eligible'.
 */
export function evaluateEligibility({ annualIncome, monthlyIncome, incomeType = 'annual', requestedAmount, creditScore, existingDebts = 0 }) {
  let computedAnnual = Number(annualIncome);
  let computedMonthly = Number(monthlyIncome);

  if (incomeType === 'monthly' && computedMonthly > 0) {
    computedAnnual = computedMonthly * 12;
  } else if (computedAnnual > 0) {
    computedMonthly = computedAnnual / 12;
  } else {
    computedAnnual = 0;
    computedMonthly = 0;
  }

  const cleanRequestedAmount = Number(requestedAmount) || 0;
  const cleanCreditScore = Number(creditScore) || 0;
  const cleanExistingDebts = Number(existingDebts) || 0;

  const reasons = [];

  // Representative 24-month tenure rate for DTI evaluation
  const estRate = getInterestRateForTenure(24);
  const estEmi = calculateEmi(cleanRequestedAmount, estRate, 24);
  const dtiRatio = computedMonthly > 0 ? round2(((cleanExistingDebts + estEmi) / computedMonthly) * 100) : 100;

  const maxByIncome = round2(computedAnnual * 5); // cap: 5x annual income
  const maxEligibleAmount = Math.max(0, Math.min(maxByIncome, cleanRequestedAmount * 1.0));

  let scoreBand;
  if (cleanCreditScore >= 750) scoreBand = 'excellent';
  else if (cleanCreditScore >= 650) scoreBand = 'good';
  else if (cleanCreditScore >= 550) scoreBand = 'fair';
  else scoreBand = 'poor';

  let result;
  if (scoreBand === 'poor') {
    result = 'Not Eligible';
    reasons.push(`Credit score of ${cleanCreditScore} is below the minimum threshold of 550.`);
  } else if (dtiRatio > 55) {
    result = 'Not Eligible';
    reasons.push(`Debt-to-Income (DTI) ratio of ${dtiRatio}% exceeds the maximum allowable limit of 55%.`);
  } else if (cleanRequestedAmount > maxByIncome) {
    result = 'Partially Eligible';
    reasons.push(`Requested amount ₹${cleanRequestedAmount.toLocaleString('en-IN')} exceeds 5x annual income limit (₹${maxByIncome.toLocaleString('en-IN')}).`);
  } else if (scoreBand === 'fair' || dtiRatio > 40) {
    result = 'Partially Eligible';
    reasons.push(
      scoreBand === 'fair'
        ? `Credit score of ${cleanCreditScore} is in the fair band (550–649).`
        : `Debt-to-Income (DTI) ratio of ${dtiRatio}% is above the standard 40% optimal threshold.`
    );
  } else {
    result = 'Eligible';
    reasons.push(`Credit score ${cleanCreditScore} (${scoreBand}) and DTI ratio of ${dtiRatio}% satisfy prime underwriting criteria.`);
  }

  return {
    annualIncome: round2(computedAnnual),
    monthlyIncome: round2(computedMonthly),
    dtiRatio,
    result,
    creditScoreBand: scoreBand,
    maxEligibleAmount: result === 'Not Eligible' ? 0 : Math.round(maxEligibleAmount),
    reasons,
  };
}

