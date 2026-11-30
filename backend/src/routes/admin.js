import { Router } from 'express';
import path from 'path';
import fs from 'fs';
import { fileURLToPath } from 'url';
import { pool } from '../db/index.js';
import { requireAuth, requireRole } from '../middleware/auth.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const uploadsDir = path.join(__dirname, '..', 'uploads');

const router = Router();
router.use(requireAuth, requireRole('admin'));

// --- Dashboard: list all applications ---
router.get('/applications', async (req, res, next) => {
  try {
    const [rows] = await pool.execute(`
      SELECT a.id, a.stage, a.status, a.created_at, a.updated_at,
             u.email, u.phone,
             k.full_name,
             e.requested_amount, e.result AS eligibility_result,
             emi.loan_amount, emi.tenure_months,
             s.review_status AS selfie_status
      FROM applications a
      JOIN users u ON u.id = a.user_id
      LEFT JOIN kyc_details k ON k.application_id = a.id
      LEFT JOIN eligibility_details e ON e.application_id = a.id
      LEFT JOIN emi_selections emi ON emi.application_id = a.id
      LEFT JOIN selfies s ON s.application_id = a.id
      ORDER BY a.updated_at DESC
    `);

    res.json({
      applications: rows.map(r => ({
        id: r.id,
        applicantName: r.full_name || r.email || r.phone || 'Unnamed applicant',
        email: r.email,
        phone: r.phone,
        loanAmountRequested: r.loan_amount || r.requested_amount || null,
        tenure: r.tenure_months || null,
        stage: r.stage,
        status: r.status,
        selfieStatus: r.selfie_status || null,
        submittedAt: r.created_at,
        updatedAt: r.updated_at,
      })),
    });
  } catch (e) { next(e); }
});

// --- Full application detail ---
router.get('/applications/:id', async (req, res, next) => {
  try {
    const appId = req.params.id;
    const [appRows] = await pool.execute(`
      SELECT a.*, u.email, u.phone, u.email_verified, u.phone_verified, u.oauth_provider
      FROM applications a JOIN users u ON u.id = a.user_id WHERE a.id = ?
    `, [appId]);
    const application = appRows[0];
    if (!application) return res.status(404).json({ error: 'Application not found.' });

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
      application,
      kyc: kyc || null,
      eligibility: eligibility ? { ...eligibility, reasons: JSON.parse(eligibility.reasons || '[]') } : null,
      emi: emi || null,
      bank: bank || null,
      declaration: declaration || null,
      selfie: selfie ? { ...selfie, imageUrl: `/api/admin/applications/${appId}/selfie-image` } : null,
    });
  } catch (e) { next(e); }
});

// --- Serve the selfie image for admin review ---
router.get('/applications/:id/selfie-image', async (req, res, next) => {
  try {
    const [rows] = await pool.execute('SELECT * FROM selfies WHERE application_id = ?', [req.params.id]);
    const selfie = rows[0];
    if (!selfie) return res.status(404).json({ error: 'No selfie on file.' });
    const filePath = path.join(uploadsDir, selfie.file_path);
    if (!fs.existsSync(filePath)) return res.status(404).json({ error: 'Selfie file missing.' });
    res.sendFile(filePath);
  } catch (e) { next(e); }
});

// --- Approve selfie ---
router.post('/applications/:id/selfie/approve', async (req, res, next) => {
  try {
    const appId = req.params.id;
    const [rows] = await pool.execute('SELECT * FROM selfies WHERE application_id = ?', [appId]);
    const selfie = rows[0];
    if (!selfie) return res.status(404).json({ error: 'No selfie submitted yet.' });

    await pool.execute(
      "UPDATE selfies SET review_status='approved', review_reason=NULL, reviewed_by=?, reviewed_at=NOW() WHERE application_id=?",
      [req.user.id, appId]
    );
    await pool.execute("UPDATE applications SET status='approved', updated_at=NOW() WHERE id=?", [appId]);

    res.json({ message: 'Selfie approved. Application marked as approved.' });
  } catch (e) { next(e); }
});

// --- Reject selfie ---
router.post('/applications/:id/selfie/reject', async (req, res, next) => {
  try {
    const appId = req.params.id;
    const { reason } = req.body;
    const [rows] = await pool.execute('SELECT * FROM selfies WHERE application_id = ?', [appId]);
    const selfie = rows[0];
    if (!selfie) return res.status(404).json({ error: 'No selfie submitted yet.' });

    await pool.execute(
      "UPDATE selfies SET review_status='rejected', review_reason=?, reviewed_by=?, reviewed_at=NOW() WHERE application_id=?",
      [reason || null, req.user.id, appId]
    );
    await pool.execute("UPDATE applications SET status='rejected', stage='selfie', updated_at=NOW() WHERE id=?", [appId]);

    res.json({ message: 'Selfie rejected. Customer will need to resubmit.' });
  } catch (e) { next(e); }
});

// --- Confirm disbursement (final admin action) ---
router.post('/applications/:id/disburse', async (req, res, next) => {
  try {
    const appId = req.params.id;
    const [rows] = await pool.execute('SELECT * FROM applications WHERE id = ?', [appId]);
    const application = rows[0];
    if (!application) return res.status(404).json({ error: 'Application not found.' });
    if (application.status !== 'approved') {
      return res.status(400).json({ error: 'Only approved applications can be disbursed.' });
    }

    await pool.execute("UPDATE applications SET status='disbursed', stage='disbursed', updated_at=NOW() WHERE id=?", [appId]);
    res.json({ message: 'Loan marked as disbursed.' });
  } catch (e) { next(e); }
});

export default router;
