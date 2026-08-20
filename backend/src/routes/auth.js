import { Router } from 'express';
import bcrypt from 'bcryptjs';
import { db } from '../db/index.js';
import { newId, signToken, generateOtp, nowPlusMinutes, isExpired, logMockNotification } from '../utils/helpers.js';
import { requireAuth } from '../middleware/auth.js';

const router = Router();

function publicUser(u) {
  return {
    id: u.id,
    role: u.role,
    email: u.email,
    phone: u.phone,
    emailVerified: !!u.email_verified,
    phoneVerified: !!u.phone_verified,
  };
}

async function getOrCreateApplication(userId) {
  let app = await db.prepare('SELECT * FROM applications WHERE user_id = ? ORDER BY created_at DESC LIMIT 1').get(userId);
  if (!app) {
    const id = newId();
    await db.prepare('INSERT INTO applications (id, user_id) VALUES (?, ?)').run(id, userId);
    app = await db.prepare('SELECT * FROM applications WHERE id = ?').get(id);
  }
  return app;
}

// --- Email + Password signup ---
router.post('/signup', async (req, res, next) => {
  try {
    const { email, password, phone } = req.body;
    const cleanEmail = (email || '').trim().toLowerCase();
    const cleanPhone = (phone || '').replace(/\D/g, '');

    if (!cleanEmail || !password) {
      return res.status(400).json({ error: 'Email and password are required.' });
    }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(cleanEmail)) {
      return res.status(400).json({ error: 'Please provide a valid email address.' });
    }
    if (password.length < 6) {
      return res.status(400).json({ error: 'Password must be at least 6 characters long.' });
    }
    if (cleanPhone && !/^[6-9]\d{9}$/.test(cleanPhone)) {
      return res.status(400).json({ error: 'Please provide a valid 10-digit Indian mobile number.' });
    }

    const existing = await db.prepare('SELECT id FROM users WHERE email = ?').get(cleanEmail);
    if (existing) return res.status(409).json({ error: 'An account with this email already exists.' });

    const id = newId();
    const passwordHash = bcrypt.hashSync(password, 10);
    await db.prepare('INSERT INTO users (id, role, email, phone, password_hash) VALUES (?, ?, ?, ?, ?)')
      .run(id, 'customer', cleanEmail, cleanPhone || null, passwordHash);

    const user = await db.prepare('SELECT * FROM users WHERE id = ?').get(id);
    await getOrCreateApplication(id);
    const token = signToken(user);
    res.status(201).json({ token, user: publicUser(user) });
  } catch (e) { next(e); }
});

// --- Email + Password login ---
router.post('/login', async (req, res, next) => {
  try {
    const { email, password } = req.body;
    const cleanEmail = (email || '').trim().toLowerCase();

    if (!cleanEmail || !password) {
      return res.status(400).json({ error: 'Email and password are required.' });
    }
    const user = await db.prepare('SELECT * FROM users WHERE LOWER(email) = ?').get(cleanEmail);
    if (!user || !user.password_hash || !bcrypt.compareSync(password, user.password_hash)) {
      return res.status(401).json({ error: 'Invalid email or password.' });
    }
    const token = signToken(user);
    res.json({ token, user: publicUser(user) });
  } catch (e) { next(e); }
});


// --- Phone signup/login (OTP-based, passwordless) ---
router.post('/phone/start', async (req, res, next) => {
  try {
    const { phone } = req.body;
    if (!phone) return res.status(400).json({ error: 'Phone number is required.' });

    let user = await db.prepare('SELECT * FROM users WHERE phone = ?').get(phone);
    if (!user) {
      const id = newId();
      await db.prepare('INSERT INTO users (id, role, phone) VALUES (?, ?, ?)').run(id, 'customer', phone);
      user = await db.prepare('SELECT * FROM users WHERE id = ?').get(id);
      await getOrCreateApplication(id);
    }

    const code = generateOtp();
    await db.prepare('INSERT INTO otps (id, user_id, channel, code, expires_at) VALUES (?, ?, ?, ?, ?)')
      .run(newId(), user.id, 'phone', code, nowPlusMinutes(5));
    logMockNotification('sms', phone, `Your EZFINANZ login OTP is ${code}`);

    // Mock provider: OTP is echoed back so the flow can be tested without a real SMS gateway.
    res.json({ message: 'OTP sent to phone.', devOtp: code });
  } catch (e) { next(e); }
});

router.post('/phone/verify', async (req, res, next) => {
  try {
    const { phone, code, email } = req.body;

    // Clean the phone number
    const cleanPhone = (phone || '').replace(/\D/g, '');

    // Clean the email
    const cleanEmail = (email || '').trim().toLowerCase();

    // Validate phone
    if (!cleanPhone) {
      return res.status(400).json({
        error: 'Phone number is required.'
      });
    }

    if (!/^[6-9]\d{9}$/.test(cleanPhone)) {
      return res.status(400).json({
        error: 'Please provide a valid 10-digit Indian mobile number.'
      });
    }

    // Validate email
    if (!cleanEmail) {
      return res.status(400).json({
        error: 'Email address is required for phone signup.'
      });
    }

    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(cleanEmail)) {
      return res.status(400).json({
        error: 'Please provide a valid email address.'
      });
    }

    // Find the user using phone number
    const user = await db
      .prepare('SELECT * FROM users WHERE phone = ?')
      .get(cleanPhone);

    if (!user) {
      return res.status(404).json({
        error: 'No account found for this phone number.'
      });
    }

    // Check whether this email is already used by another user
    const emailOwner = await db
      .prepare(
        'SELECT id FROM users WHERE LOWER(email) = ? AND id != ?'
      )
      .get(cleanEmail, user.id);

    if (emailOwner) {
      return res.status(409).json({
        error: 'This email is already linked to another account.'
      });
    }

    // Find latest unused phone OTP
    const otp = await db
      .prepare(
        `SELECT * FROM otps
         WHERE user_id = ?
         AND channel = ?
         AND consumed = 0
         ORDER BY created_at DESC
         LIMIT 1`
      )
      .get(user.id, 'phone');

    // Validate OTP
    if (!otp || otp.code !== code) {
      return res.status(400).json({
        error: 'Incorrect OTP.'
      });
    }

    // Check OTP expiry
    if (isExpired(otp.expires_at)) {
      return res.status(400).json({
        error: 'OTP has expired. Please request a new one.'
      });
    }

    // Mark OTP as consumed
    await db
      .prepare('UPDATE otps SET consumed = 1 WHERE id = ?')
      .run(otp.id);

    /*
     * Phone is now verified.
     *
     * Email is saved here, but we DO NOT mark it
     * as verified. The user must verify the email
     * separately in the Email & Phone Verification step.
     */
    await db
      .prepare(
        `UPDATE users
         SET phone_verified = 1,
             email = ?,
             email_verified = 0
         WHERE id = ?`
      )
      .run(cleanEmail, user.id);

    // Get updated user
    const updated = await db
      .prepare('SELECT * FROM users WHERE id = ?')
      .get(user.id);

    // Create JWT token
    const token = signToken(updated);

    res.json({
      token,
      user: publicUser(updated)
    });

  } catch (e) {
    next(e);
  }
});

// --- OAuth (mock Google login) ---
router.post('/oauth/google', async (req, res, next) => {
  try {
    const { email, name } = req.body;
    if (!email) return res.status(400).json({ error: 'Mock OAuth requires an email to simulate the Google profile.' });

    let user = await db.prepare('SELECT * FROM users WHERE email = ?').get(email);
    if (!user) {
      const id = newId();
      await db.prepare('INSERT INTO users (id, role, email, oauth_provider, email_verified) VALUES (?, ?, ?, ?, 1)')
        .run(id, 'customer', email, 'google');
      user = await db.prepare('SELECT * FROM users WHERE id = ?').get(id);
      await getOrCreateApplication(id);
    }
    const token = signToken(user);
    res.json({ token, user: publicUser(user), mock: true, note: `Simulated Google OAuth for ${name || email}` });
  } catch (e) { next(e); }
});

// --- Send / verify email OTP ---
router.post('/email/send-otp', requireAuth, async (req, res, next) => {
  try {
    const user = req.user;
    if (!user.email) return res.status(400).json({ error: 'No email on file for this account.' });

    const code = generateOtp();
    await db.prepare('INSERT INTO otps (id, user_id, channel, code, expires_at) VALUES (?, ?, ?, ?, ?)')
      .run(newId(), user.id, 'email', code, nowPlusMinutes(5));
    logMockNotification('email', user.email, `Your EZFINANZ verification code is ${code}`);

    res.json({ message: 'Verification code sent to email.', devOtp: code });
  } catch (e) { next(e); }
});

router.post('/email/verify-otp', requireAuth, async (req, res, next) => {
  try {
    const { code } = req.body;
    const otp = await db.prepare(
      'SELECT * FROM otps WHERE user_id = ? AND channel = ? AND consumed = 0 ORDER BY created_at DESC LIMIT 1'
    ).get(req.user.id, 'email');

    if (!otp || otp.code !== code) return res.status(400).json({ error: 'Incorrect verification code.' });
    if (isExpired(otp.expires_at)) return res.status(400).json({ error: 'Code has expired. Please request a new one.' });

    await db.prepare('UPDATE otps SET consumed = 1 WHERE id = ?').run(otp.id);
    await db.prepare('UPDATE users SET email_verified = 1 WHERE id = ?').run(req.user.id);
    res.json({ message: 'Email verified.' });
  } catch (e) { next(e); }
});

// --- Send / verify phone OTP (for users who signed up via email but still need phone verification) ---
router.post('/phone/send-otp', requireAuth, async (req, res, next) => {
  try {
    const { phone } = req.body;
    if (!phone) return res.status(400).json({ error: 'Phone number is required.' });

    const conflict = await db.prepare('SELECT id FROM users WHERE phone = ? AND id != ?').get(phone, req.user.id);
    if (conflict) return res.status(409).json({ error: 'This phone number is already linked to another account.' });

    await db.prepare('UPDATE users SET phone = ? WHERE id = ?').run(phone, req.user.id);

    const code = generateOtp();
    await db.prepare('INSERT INTO otps (id, user_id, channel, code, expires_at) VALUES (?, ?, ?, ?, ?)')
      .run(newId(), req.user.id, 'phone', code, nowPlusMinutes(5));
    logMockNotification('sms', phone, `Your EZFINANZ verification code is ${code}`);

    res.json({ message: 'OTP sent to phone.', devOtp: code });
  } catch (e) { next(e); }
});

router.post('/phone/verify-otp', requireAuth, async (req, res, next) => {
  try {
    const { code } = req.body;
    const otp = await db.prepare(
      'SELECT * FROM otps WHERE user_id = ? AND channel = ? AND consumed = 0 ORDER BY created_at DESC LIMIT 1'
    ).get(req.user.id, 'phone');

    if (!otp || otp.code !== code) return res.status(400).json({ error: 'Incorrect OTP.' });
    if (isExpired(otp.expires_at)) return res.status(400).json({ error: 'OTP has expired. Please request a new one.' });

    await db.prepare('UPDATE otps SET consumed = 1 WHERE id = ?').run(otp.id);
    await db.prepare('UPDATE users SET phone_verified = 1 WHERE id = ?').run(req.user.id);
    res.json({ message: 'Phone verified.' });
  } catch (e) { next(e); }
});

router.get('/me', requireAuth, async (req, res) => {
  res.json({ user: publicUser(req.user) });
});

export default router;
