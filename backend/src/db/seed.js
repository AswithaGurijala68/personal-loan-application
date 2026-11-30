import bcrypt from 'bcryptjs';
import { pool, initDb } from './index.js';
import { newId } from '../utils/helpers.js';

async function upsertAdmin(email, password) {
  const [rows] = await pool.execute('SELECT id FROM users WHERE email = ?', [email]);
  if (rows.length > 0) {
    console.log(`Admin already exists: ${email}`);
    return;
  }
  const id = newId();
  const hash = bcrypt.hashSync(password, 10);
  await pool.execute(
    'INSERT INTO users (id, role, email, password_hash, email_verified, phone_verified) VALUES (?, ?, ?, ?, 1, 1)',
    [id, 'admin', email, hash]
  );
  console.log(`Created admin: ${email} / ${password}`);
}

async function main() {
  await initDb(); // safe to re-run — CREATE TABLE IF NOT EXISTS
  await upsertAdmin('admin@ezfinanz.com', 'Admin@123');
  console.log('Seed complete.');
  await pool.end();
}

main().catch((err) => {
  console.error('Seed failed:', err);
  process.exit(1);
});
