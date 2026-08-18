# EZFINANZ — Personal Loan Application System

A full personal loan application solution: customers apply online through an 8-step
guided flow, admins review and approve applications from a dashboard. Built for the
EZFINANZ Round 2 technical challenge.

**Stack:** React (Vite) + Tailwind CSS on the frontend · Node.js/Express + MySQL
(`mysql2`) on the backend · JWT auth · all third-party services (SMS, email,
KYC, credit bureau) are simulated as described in the assignment notes.

---

## 1. Project structure

```
loan-app/
├── backend/      Express API + MySQL database
└── frontend/     React + Vite + Tailwind app
```

## 2. Prerequisites

- Node.js 18+ and npm
- MySQL 8+ (local install, or run the included `docker-compose.yml`)

## 3. Setting up MySQL

**Option A — Docker (quickest):**
```bash
cd backend
docker compose up -d       # starts MySQL 8 on localhost:3306, db "ezfinanz", root/root
```

**Option B — local MySQL install:**
```sql
CREATE DATABASE ezfinanz;
```
(adjust the credentials in `backend/.env` to match your local MySQL user/password)

## 4. Running the backend

```bash
cd backend
npm install
cp .env.example .env    # edit DATABASE_URL if your MySQL isn't on root/root@localhost:3306
npm run seed             # creates tables (if needed) + the default admin account, safe to re-run
npm start                 # runs on http://localhost:4000
```

Tables are also created automatically on server start (`CREATE TABLE IF NOT EXISTS`),
so `npm run seed` is really just there to seed the admin account — but it's safe and
convenient to run it first.

**Default admin login:** `admin@ezfinanz.com` / `Admin@123`

## 5. Running the frontend

In a second terminal:

```bash
cd frontend
npm install
npm run dev       # runs on http://localhost:5173 (or similar, Vite will tell you)
```

The frontend is pre-configured (via `frontend/.env`) to call the backend at
`http://localhost:4000/api`. Change `VITE_API_URL` in `frontend/.env` if you run the
backend on a different port/host.

## 6. Trying it out

1. Open the frontend URL, sign up as a customer (Email, Phone, or the mock Google
   OAuth tab all work).
2. Verify email and phone — OTPs aren't sent to a real inbox/phone; the code is
   shown directly in the UI (and logged on the backend console) since this is a
   simulated integration, per the assignment notes.
3. Walk through KYC → eligibility → EMI selection → bank account → declaration →
   live selfie (camera or file upload both work).
4. Once submitted, the application shows "Waiting for admin review."
5. Log out, log back in with the admin account, open the application from the
   dashboard, and approve or reject the selfie. Approving unlocks a "Confirm
   disbursement" action.

## 7. What's simulated vs. real

Per the assignment's technical notes, the following are **simulated** (no real
third-party integration, but the flow is fully functional end-to-end):
- Email delivery and SMS delivery of OTPs (code is returned by the API/shown in UI)
- Google OAuth (a form collects a name + email and issues a real JWT session — no
  real Google account required)
- KYC document verification and credit bureau checks

The following are **real, working logic**, not mocked:
- Password hashing (bcrypt) and JWT-based auth with role-based access control
- Eligibility engine (credit score bands + Debt-to-Income ratio + income-based caps)
- EMI calculator (standard amortization formula)
- IRR calculator — solved numerically (Newton-Raphson) from the lender's cash-flow
  perspective (net disbursement out, EMI stream in), so it reflects the *true*
  effective annual rate once processing fee + GST + other charges are factored in
- All data persistence (MySQL, via connection pooling), file upload handling for
  selfies, and the full application state machine

## 8. API overview

All endpoints are under `/api`. See `backend/src/routes/` for full details:
- `auth.js` — signup, login, phone OTP, email OTP, mock OAuth
- `application.js` — the customer-facing step-by-step flow (KYC, eligibility, EMI
  preview/select, bank account, declaration, selfie upload)
- `admin.js` — application list, application detail, selfie approve/reject, disburse

## 9. Database schema

Nine tables, all created automatically on server start: `users`, `otps`,
`applications`, `kyc_details`, `eligibility_details`, `emi_selections`,
`bank_accounts`, `declarations`, `selfies`. Detail tables are keyed 1:1 on
`applications.id` (foreign key). See `backend/src/db/index.js` for full DDL.

## 10. Notes on scope

This was built to demonstrate a complete, working flow end-to-end rather than a
production-grade system. In a real deployment you'd add things like: real SMS/email
providers, file storage in S3/GCS rather than local disk, stricter input validation,
refresh tokens, DB migrations (rather than `CREATE TABLE IF NOT EXISTS`), and audit
logging on admin actions.
