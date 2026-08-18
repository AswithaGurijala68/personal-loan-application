import mysql from 'mysql2/promise';
import dotenv from 'dotenv';

dotenv.config();

// --- Connection ---
// Set DATABASE_URL in backend/.env, e.g.:
//   DATABASE_URL=mysql://root:root@localhost:3306/ezfinanz
// Falls back to discrete MYSQL_* vars / sane local defaults if DATABASE_URL isn't set.
export const pool = process.env.DATABASE_URL
  ? mysql.createPool(process.env.DATABASE_URL)
  : mysql.createPool({
      host: process.env.MYSQL_HOST || 'localhost',
      port: Number(process.env.MYSQL_PORT) || 3306,
      user: process.env.MYSQL_USER || 'root',
      password: process.env.MYSQL_PASSWORD || 'root',
      database: process.env.MYSQL_DATABASE || 'ezfinanz',
      waitForConnections: true,
      connectionLimit: 10,
    });

/**
 * Tiny sqlite-style compatibility layer over `mysql2`.
 *
 * The route files were originally written against better-sqlite3's
 * synchronous `db.prepare(sql).get/all/run(...params)` API. mysql2
 * conveniently uses the same `?` placeholder style as SQLite, so the
 * queries themselves are unchanged — only the calls now need `await`,
 * and this shim provides the same three methods, async.
 */
export const db = {
  prepare(sql) {
    return {
      async get(...params) {
        const [rows] = await pool.query(sql, params);
        return rows[0];
      },
      async all(...params) {
        const [rows] = await pool.query(sql, params);
        return rows;
      },
      async run(...params) {
        const [result] = await pool.query(sql, params);
        return { changes: result.affectedRows, insertId: result.insertId };
      },
    };
  },
};

// --- Schema ---
// Run as separate statements (rather than one multi-statement query) so the
// shared pool never needs `multipleStatements: true`, which is best left off
// for a pool that also runs ordinary parameterized app queries.
const SCHEMA_STATEMENTS = [
  `CREATE TABLE IF NOT EXISTS users (
    id VARCHAR(36) PRIMARY KEY,
    role VARCHAR(20) NOT NULL DEFAULT 'customer', -- 'customer' | 'admin'
    email VARCHAR(255) UNIQUE,
    phone VARCHAR(32) UNIQUE,
    password_hash VARCHAR(255),
    oauth_provider VARCHAR(50),
    email_verified INT NOT NULL DEFAULT 0,
    phone_verified INT NOT NULL DEFAULT 0,
    created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP
  ) ENGINE=InnoDB`,

  `CREATE TABLE IF NOT EXISTS otps (
    id VARCHAR(36) PRIMARY KEY,
    user_id VARCHAR(36) NOT NULL,
    channel VARCHAR(20) NOT NULL, -- 'email' | 'phone'
    code VARCHAR(10) NOT NULL,
    expires_at DATETIME NOT NULL,
    consumed INT NOT NULL DEFAULT 0,
    created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (user_id) REFERENCES users(id)
  ) ENGINE=InnoDB`,

  `CREATE TABLE IF NOT EXISTS applications (
    id VARCHAR(36) PRIMARY KEY,
    user_id VARCHAR(36) NOT NULL,
    stage VARCHAR(30) NOT NULL DEFAULT 'verification', -- verification -> kyc -> eligibility -> emi -> bank -> declaration -> selfie -> review -> approved/rejected/disbursed
    status VARCHAR(30) NOT NULL DEFAULT 'in_progress', -- in_progress | waiting_review | approved | rejected | disbursed
    created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (user_id) REFERENCES users(id)
  ) ENGINE=InnoDB`,

  `CREATE TABLE IF NOT EXISTS kyc_details (
    application_id VARCHAR(36) PRIMARY KEY,
    full_name VARCHAR(255) NOT NULL,
    dob VARCHAR(20),
    gender VARCHAR(20),
    address TEXT NOT NULL,
    id_type VARCHAR(50) NOT NULL,
    id_number VARCHAR(100) NOT NULL,
    id_document_path TEXT,
    FOREIGN KEY (application_id) REFERENCES applications(id)
  ) ENGINE=InnoDB`,

  `CREATE TABLE IF NOT EXISTS eligibility_details (
    application_id VARCHAR(36) PRIMARY KEY,
    annual_income DOUBLE NOT NULL,
    requested_amount DOUBLE NOT NULL,
    credit_score INT NOT NULL,
    existing_debts DOUBLE NOT NULL DEFAULT 0,
    employer_name VARCHAR(255),
    designation VARCHAR(255),
    dti_ratio DOUBLE,
    result VARCHAR(30), -- Eligible | Partially Eligible | Not Eligible
    max_eligible_amount DOUBLE,
    reasons TEXT,
    FOREIGN KEY (application_id) REFERENCES applications(id)
  ) ENGINE=InnoDB`,

  `CREATE TABLE IF NOT EXISTS emi_selections (
    application_id VARCHAR(36) PRIMARY KEY,
    loan_amount DOUBLE NOT NULL,
    tenure_months INT NOT NULL,
    annual_interest_rate DOUBLE NOT NULL,
    processing_fee DOUBLE NOT NULL,
    gst_on_fee DOUBLE NOT NULL,
    other_charges DOUBLE NOT NULL,
    final_principal DOUBLE NOT NULL,
    emi DOUBLE NOT NULL,
    total_interest DOUBLE NOT NULL,
    total_repayment DOUBLE NOT NULL,
    total_charges DOUBLE NOT NULL,
    net_disbursement DOUBLE NOT NULL,
    irr DOUBLE NOT NULL,
    FOREIGN KEY (application_id) REFERENCES applications(id)
  ) ENGINE=InnoDB`,

  `CREATE TABLE IF NOT EXISTS bank_accounts (
    application_id VARCHAR(36) PRIMARY KEY,
    account_holder_name VARCHAR(255) NOT NULL,
    account_number VARCHAR(50) NOT NULL,
    ifsc_code VARCHAR(20) NOT NULL,
    bank_name VARCHAR(255) NOT NULL,
    FOREIGN KEY (application_id) REFERENCES applications(id)
  ) ENGINE=InnoDB`,

  `CREATE TABLE IF NOT EXISTS declarations (
    application_id VARCHAR(36) PRIMARY KEY,
    accepted INT NOT NULL DEFAULT 0,
    accepted_at DATETIME NULL,
    FOREIGN KEY (application_id) REFERENCES applications(id)
  ) ENGINE=InnoDB`,

  `CREATE TABLE IF NOT EXISTS selfies (
    application_id VARCHAR(36) PRIMARY KEY,
    file_path VARCHAR(255) NOT NULL,
    submitted_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    review_status VARCHAR(20) NOT NULL DEFAULT 'pending', -- pending | approved | rejected
    review_reason TEXT,
    reviewed_by VARCHAR(36),
    reviewed_at DATETIME NULL,
    FOREIGN KEY (application_id) REFERENCES applications(id)
  ) ENGINE=InnoDB`,
];

export async function initDb() {
  for (const stmt of SCHEMA_STATEMENTS) {
    await pool.query(stmt);
  }
}

export default db;
