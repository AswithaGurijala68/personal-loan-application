import bcrypt from 'bcryptjs';
import { db, pool, initDb } from './index.js';
import { newId } from '../utils/helpers.js';

async function upsertAdmin(email, password) {
  const existing = await db.prepare('SELECT id FROM users WHERE email = ?').get(email);
  if (existing) {
    console.log(`Admin already exists: ${email}`);
    return;
  }
  const id = newId();
  const hash = bcrypt.hashSync(password, 10);
  await db.prepare('INSERT INTO users (id, role, email, password_hash, email_verified, phone_verified) VALUES (?, ?, ?, ?, 1, 1)')
    .run(id, 'admin', email, hash);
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
