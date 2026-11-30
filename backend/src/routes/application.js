import { Router } from 'express';
import multer from 'multer';
import path from 'path';
import fs from 'fs';
import { fileURLToPath } from 'url';
import { pool } from '../db/index.js';
import { requireAuth } from '../middleware/auth.js';
import { newId } from '../utils/helpers.js';
import { computeFullLoanTerms, evaluateEligibility, getInterestRateForTenure } from '../utils/loanCalc.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const uploadsDir = path.join(__dirname, '..', 'uploads');
fs.mkdirSync(uploadsDir, { recursive: true });

const storage = multer.diskStorage({
  destination: (req, file, cb) => cb(null, uploadsDir),
  filename: (req, file, cb) => {
    const ext = file.mimetype === 'image/png' ? '.png' : '.jpg';
    cb(null, `${newId()}${ext}`);
  },
});
const upload = multer({ storage, limits: { fileSize: 8 * 1024 * 1024 } });

const router = Router();
router.use(requireAuth);

async function getApp(userId) {
  const [rows] = await pool.execute(
    'SELECT * FROM applications WHERE user_id = ? ORDER BY created_at DESC LIMIT 1',
    [userId]
  );
  return rows[0];
}

async function touchApp(id, stage) {
  await pool.execute('UPDATE applications SET stage = ?, updated_at = NOW() WHERE id = ?', [stage, id]);
}

async function requireApp(req, res, next) {
  try {
    const app = await getApp(req.user.id);
    if (!app) return res.status(404).json({ error: 'No application found for this account.' });
    req.application = app;
    next();
  } catch (e) { next(e); }
}

function requireVerified(req, res, next) {
  if (!req.user.email_verified || !req.user.phone_verified) {
    return res.status(403).json({ error: 'Please verify both your email and phone before continuing.' });
  }
  next();
}

// --- Full application snapshot (used to resume the wizard / show status) ---
router.get('/', requireApp, async (req, res, next) => {
  try {
    const appId = req.application.id;
    const [
      [kycRows],
      [eligibilityRows],
      [emiRows],
      [bankRows],
      [declarationRows],
      [selfieRows],
    ] = await Promise.all([
      pool.execute('SELECT * FROM kyc_details WHERE application_id = ?', [appId]),
      pool.execute('SELECT * FROM eligibility_details WHERE application_id = ?', [appId]),
      pool.execute('SELECT * FROM emi_selections WHERE application_id = ?', [appId]),
      pool.execute('SELECT * FROM bank_accounts WHERE application_id = ?', [appId]),
      pool.execute('SELECT * FROM declarations WHERE application_id = ?', [appId]),
      pool.execute('SELECT * FROM selfies WHERE application_id = ?', [appId]),
    ]);
    const kyc = kycRows[0];
    const eligibility = eligibilityRows[0];
    const emi = emiRows[0];
    const bank = bankRows[0];
    const declaration = declarationRows[0];
    const selfie = selfieRows[0];

    res.json({
      application: req.application,
      kyc: kyc || null,
      eligibility: eligibility ? { ...eligibility, reasons: JSON.parse(eligibility.reasons || '[]') } : null,
      emi: emi || null,
      bank: bank || null,
      declaration: declaration || null,
      selfie: selfie ? { ...selfie, file_path: undefined, hasSelfie: true } : null,
    });
  } catch (e) { next(e); }
});

// --- Step 3: KYC ---
router.post('/kyc', requireApp, requireVerified, async (req, res, next) => {
  try {
    const { fullName, dob, gender, address, idType, idNumber } = req.body;

    // Full Name
    const cleanName = (fullName || '').trim();
    if (!cleanName) {
      return res.status(400).json({ error: 'Full name is required.' });
    }
    if (cleanName.length < 3 || cleanName.length > 60) {
      return res.status(400).json({ error: 'Full name must be between 3 and 60 characters.' });
    }
    if (!/^[A-Za-z]+(?:[ .'-][A-Za-z]+)*$/.test(cleanName)) {
      return res.status(400).json({ error: 'Full name should only contain letters, spaces, hyphens, periods, or apostrophes.' });
    }

    // Date of Birth & Age check
    if (!dob) {
      return res.status(400).json({ error: 'Date of birth is required.' });
    }
    const birthDate = new Date(`${dob}T00:00:00`);
    if (Number.isNaN(birthDate.getTime())) {
      return res.status(400).json({ error: 'Invalid date of birth format.' });
    }
    const today = new Date();
    let age = today.getFullYear() - birthDate.getFullYear();
    const mDiff = today.getMonth() - birthDate.getMonth();
    if (mDiff < 0 || (mDiff === 0 && today.getDate() < birthDate.getDate())) {
      age--;
    }
    if (age < 18) {
      return res.status(400).json({ error: 'You must be at least 18 years old to apply for a loan.' });
    }
    if (age > 100) {
      return res.status(400).json({ error: 'Please provide a valid date of birth.' });
    }

    // Gender
    const validGenders = ['Female', 'Male', 'Other', 'Prefer not to say'];
    if (!gender || !validGenders.includes(gender)) {
      return res.status(400).json({ error: 'Please select a valid gender.' });
    }

    // Address
    const cleanAddress = (address || '').trim();
    if (!cleanAddress || cleanAddress.length < 10) {
      return res.status(400).json({ error: 'Current address must be at least 10 characters.' });
    }
    if (cleanAddress.length > 250) {
      return res.status(400).json({ error: 'Address cannot exceed 250 characters.' });
    }

    // ID Type & ID Number
    const validIdTypes = ['Aadhaar', 'PAN', 'Passport', 'Voter ID'];
    if (!idType || !validIdTypes.includes(idType)) {
      return res.status(400).json({ error: 'Please select a valid ID type (Aadhaar, PAN, Passport, Voter ID).' });
    }

    const cleanIdNumber = (idNumber || '').trim().toUpperCase();
    if (!cleanIdNumber) {
      return res.status(400).json({ error: `${idType} number is required.` });
    }

    if (idType === 'Aadhaar' && !/^\d{12}$/.test(cleanIdNumber)) {
      return res.status(400).json({ error: 'Aadhaar number must contain exactly 12 digits.' });
    }
    if (idType === 'PAN' && !/^[A-Z]{5}[0-9]{4}[A-Z]$/.test(cleanIdNumber)) {
      return res.status(400).json({ error: 'PAN number must be 10 characters in the format ABCDE1234F.' });
    }
    if (idType === 'Passport' && !/^[A-Z][0-9]{7}$/.test(cleanIdNumber)) {
      return res.status(400).json({ error: 'Passport number must start with a letter followed by 7 digits.' });
    }
    if (idType === 'Voter ID' && !/^[A-Z]{3}[0-9]{7}$/.test(cleanIdNumber)) {
      return res.status(400).json({ error: 'Voter ID must be 3 letters followed by 7 digits.' });
    }

    const appId = req.application.id;
    const [existingRows] = await pool.execute('SELECT application_id FROM kyc_details WHERE application_id = ?', [appId]);
    if (existingRows.length > 0) {
      await pool.execute(
        'UPDATE kyc_details SET full_name=?, dob=?, gender=?, address=?, id_type=?, id_number=? WHERE application_id=?',
        [cleanName, dob, gender, cleanAddress, idType, cleanIdNumber, appId]
      );
    } else {
      await pool.execute(
        'INSERT INTO kyc_details (application_id, full_name, dob, gender, address, id_type, id_number) VALUES (?, ?, ?, ?, ?, ?, ?)',
        [appId, cleanName, dob, gender, cleanAddress, idType, cleanIdNumber]
      );
    }
    await touchApp(appId, 'eligibility');
    res.json({ message: 'KYC details saved successfully.' });
  } catch (e) { next(e); }
});

// --- Step 4: Eligibility ---
router.post('/eligibility', requireApp, async (req, res, next) => {
  try {
    const { annualIncome, monthlyIncome, incomeType = 'annual', requestedAmount, creditScore, existingDebts, employerName, designation } = req.body;

    const incomeVal = incomeType === 'monthly' ? Number(monthlyIncome) : Number(annualIncome);
    if (!incomeVal || incomeVal <= 0 || !Number.isFinite(incomeVal)) {
      return res.status(400).json({ error: 'A valid positive income amount is required.' });
    }

    const amountNum = Number(requestedAmount);
    if (!amountNum || amountNum < 10000 || amountNum > 10000000) {
      return res.status(400).json({ error: 'Requested loan amount must be between ₹10,000 and ₹1,00,00,000.' });
    }

    const scoreNum = Number(creditScore);
    if (!scoreNum || !Number.isInteger(scoreNum) || scoreNum < 300 || scoreNum > 900) {
      return res.status(400).json({ error: 'Credit score must be a whole number between 300 and 900.' });
    }

    const debtsNum = existingDebts !== undefined && existingDebts !== '' ? Number(existingDebts) : 0;
    if (debtsNum < 0 || !Number.isFinite(debtsNum)) {
      return res.status(400).json({ error: 'Existing debts cannot be negative.' });
    }

    const evalResult = evaluateEligibility({
      annualIncome: incomeType === 'monthly' ? incomeVal * 12 : incomeVal,
      monthlyIncome: incomeType === 'monthly' ? incomeVal : incomeVal / 12,
      incomeType,
      requestedAmount: amountNum,
      creditScore: scoreNum,
      existingDebts: debtsNum,
    });

    const appId = req.application.id;
    const [existingRows] = await pool.execute('SELECT application_id FROM eligibility_details WHERE application_id = ?', [appId]);
    const reasonsJson = JSON.stringify(evalResult.reasons);

    if (existingRows.length > 0) {
      await pool.execute(
        `UPDATE eligibility_details SET annual_income=?, requested_amount=?, credit_score=?, existing_debts=?,
         employer_name=?, designation=?, dti_ratio=?, result=?, max_eligible_amount=?, reasons=? WHERE application_id=?`,
        [evalResult.annualIncome, amountNum, scoreNum, debtsNum, employerName?.trim() || null, designation?.trim() || null,
          evalResult.dtiRatio, evalResult.result, evalResult.maxEligibleAmount, reasonsJson, appId]
      );
    } else {
      await pool.execute(
        `INSERT INTO eligibility_details (application_id, annual_income, requested_amount, credit_score, existing_debts,
         employer_name, designation, dti_ratio, result, max_eligible_amount, reasons)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
        [appId, evalResult.annualIncome, amountNum, scoreNum, debtsNum, employerName?.trim() || null, designation?.trim() || null,
          evalResult.dtiRatio, evalResult.result, evalResult.maxEligibleAmount, reasonsJson]
      );
    }

    if (evalResult.result !== 'Not Eligible') await touchApp(appId, 'emi');
    res.json({ ...evalResult });
  } catch (e) { next(e); }
});

// --- Step 5a: live EMI/IRR calculator preview ---
router.post('/emi/preview', (req, res) => {
  const { loanAmount, tenureMonths } = req.body;
  const amt = Number(loanAmount);
  const ten = Number(tenureMonths);

  if (!amt || amt < 10000 || amt > 10000000) {
    return res.status(400).json({ error: 'Valid loan amount between ₹10,000 and ₹1,00,00,000 is required.' });
  }
  const validTenures = [6, 12, 18, 24, 36];
  if (!ten || !validTenures.includes(ten)) {
    return res.status(400).json({ error: 'Please choose a valid tenure (6, 12, 18, 24, or 36 months).' });
  }

  const rate = getInterestRateForTenure(ten);
  const terms = computeFullLoanTerms({
    loanAmount: amt,
    tenureMonths: ten,
    annualInterestRate: rate,
  });
  res.json(terms);
});

// --- Step 5b: confirm EMI selection ---
router.post('/emi/select', requireApp, async (req, res, next) => {
  try {
    const { loanAmount, tenureMonths } = req.body;
    const amt = Number(loanAmount);
    const ten = Number(tenureMonths);

    if (!amt || amt < 10000 || amt > 10000000) {
      return res.status(400).json({ error: 'Valid loan amount between ₹10,000 and ₹1,00,00,000 is required.' });
    }
    const validTenures = [6, 12, 18, 24, 36];
    if (!ten || !validTenures.includes(ten)) {
      return res.status(400).json({ error: 'Please choose a valid tenure (6, 12, 18, 24, or 36 months).' });
    }

    const rate = getInterestRateForTenure(ten);
    const t = computeFullLoanTerms({ loanAmount: amt, tenureMonths: ten, annualInterestRate: rate });

    const appId = req.application.id;
    const [existingRows] = await pool.execute('SELECT application_id FROM emi_selections WHERE application_id = ?', [appId]);
    const vals = [t.loanAmount, t.tenureMonths, t.annualInterestRate, t.processingFee, t.gstOnFee, t.otherCharges,
      t.finalPrincipal, t.emi, t.totalInterest, t.totalRepayment, t.totalCharges, t.netDisbursement, t.irr];

    if (existingRows.length > 0) {
      await pool.execute(
        `UPDATE emi_selections SET loan_amount=?, tenure_months=?, annual_interest_rate=?, processing_fee=?, gst_on_fee=?,
         other_charges=?, final_principal=?, emi=?, total_interest=?, total_repayment=?, total_charges=?, net_disbursement=?, irr=?
         WHERE application_id=?`,
        [...vals, appId]
      );
    } else {
      await pool.execute(
        `INSERT INTO emi_selections (application_id, loan_amount, tenure_months, annual_interest_rate, processing_fee, gst_on_fee,
         other_charges, final_principal, emi, total_interest, total_repayment, total_charges, net_disbursement, irr)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
        [appId, ...vals]
      );
    }

    await touchApp(appId, 'bank');
    res.json(t);
  } catch (e) { next(e); }
});

// --- Step 6: Bank account ---
router.post('/bank-account', requireApp, async (req, res, next) => {
  try {
    const { accountHolderName, accountNumber, confirmAccountNumber, ifscCode, bankName } = req.body;

    const cleanHolder = (accountHolderName || '').trim();
    if (!cleanHolder || cleanHolder.length < 3) {
      return res.status(400).json({ error: 'Account holder name must be at least 3 characters.' });
    }
    if (!/^[A-Za-z]+(?:[ .'-][A-Za-z]+)*$/.test(cleanHolder)) {
      return res.status(400).json({ error: 'Account holder name should only contain letters and valid separators.' });
    }

    const cleanAcc = (accountNumber || '').trim();
    if (!cleanAcc || !/^\d{9,18}$/.test(cleanAcc)) {
      return res.status(400).json({ error: 'Account number must contain between 9 and 18 digits.' });
    }

    if (confirmAccountNumber !== undefined && confirmAccountNumber !== null && confirmAccountNumber !== cleanAcc) {
      return res.status(400).json({ error: 'Account number and confirmation do not match.' });
    }

    const cleanIfsc = (ifscCode || '').trim().toUpperCase();
    const ifscPattern = /^[A-Z]{4}0[A-Z0-9]{6}$/;
    if (!ifscPattern.test(cleanIfsc)) {
      return res.status(400).json({ error: 'Invalid IFSC code format (e.g. HDFC0001234, SBIN0000456).' });
    }

    const cleanBank = (bankName || '').trim();
    if (!cleanBank || cleanBank.length < 2) {
      return res.status(400).json({ error: 'Bank name is required.' });
    }

    const appId = req.application.id;
    const [existingRows] = await pool.execute('SELECT application_id FROM bank_accounts WHERE application_id = ?', [appId]);
    if (existingRows.length > 0) {
      await pool.execute(
        'UPDATE bank_accounts SET account_holder_name=?, account_number=?, ifsc_code=?, bank_name=? WHERE application_id=?',
        [cleanHolder, cleanAcc, cleanIfsc, cleanBank, appId]
      );
    } else {
      await pool.execute(
        'INSERT INTO bank_accounts (application_id, account_holder_name, account_number, ifsc_code, bank_name) VALUES (?, ?, ?, ?, ?)',
        [appId, cleanHolder, cleanAcc, cleanIfsc, cleanBank]
      );
    }
    await touchApp(appId, 'declaration');
    res.json({ message: 'Bank account saved successfully.' });
  } catch (e) { next(e); }
});

// --- Step 7: Declaration ---
router.post('/declaration', requireApp, async (req, res, next) => {
  try {
    const { accepted } = req.body;
    if (!accepted) return res.status(400).json({ error: 'You must review and accept the declaration to continue.' });

    const appId = req.application.id;
    const [existingRows] = await pool.execute('SELECT application_id FROM declarations WHERE application_id = ?', [appId]);
    if (existingRows.length > 0) {
      await pool.execute('UPDATE declarations SET accepted=1, accepted_at=NOW() WHERE application_id=?', [appId]);
    } else {
      await pool.execute('INSERT INTO declarations (application_id, accepted, accepted_at) VALUES (?, 1, NOW())', [appId]);
    }
    await touchApp(appId, 'selfie');
    res.json({ message: 'Declaration accepted.' });
  } catch (e) { next(e); }
});

// --- Step 8: Selfie / photo verification (final step) ---
router.post('/selfie', requireApp, upload.single('selfie'), async (req, res, next) => {
  try {
    if (!req.file) return res.status(400).json({ error: 'A selfie or live photo image is required.' });

    const appId = req.application.id;
    const [existingRows] = await pool.execute('SELECT application_id FROM selfies WHERE application_id = ?', [appId]);
    if (existingRows.length > 0) {
      await pool.execute(
        "UPDATE selfies SET file_path=?, submitted_at=NOW(), review_status='pending', review_reason=NULL WHERE application_id=?",
        [req.file.filename, appId]
      );
    } else {
      await pool.execute('INSERT INTO selfies (application_id, file_path) VALUES (?, ?)', [appId, req.file.filename]);
    }

    await pool.execute("UPDATE applications SET stage='review', status='waiting_review', updated_at=NOW() WHERE id=?", [appId]);
    res.json({ message: 'Selfie submitted. Your application is now waiting for admin review.' });
  } catch (e) { next(e); }
});

export default router;

