import jwt from 'jsonwebtoken';
import { v4 as uuid } from 'uuid';

export const JWT_SECRET = process.env.JWT_SECRET || 'ezfinanz-dev-secret-change-me';

export function signToken(user) {
  return jwt.sign({ sub: user.id, role: user.role }, JWT_SECRET, { expiresIn: '7d' });
}

export function newId() {
  return uuid();
}

// Mock OTP generator — in production this would call a real SMS/Email provider.
// For this assignment, the OTP is returned in the API response (and logged)
// so the flow is fully testable without real third-party services.
export function generateOtp() {
  return String(Math.floor(100000 + Math.random() * 900000));
}

export function nowPlusMinutes(mins) {
  // Return a Date object (not an ISO string) — mysql2 serializes JS Date
  // objects to MySQL's DATETIME format automatically, whereas a raw ISO
  // string like "...T...Z" is rejected by DATETIME columns.
  return new Date(Date.now() + mins * 60 * 1000);
}

export function isExpired(isoString) {
  return new Date(isoString).getTime() < Date.now();
}

export function logMockNotification(channel, target, message) {
  // Simulated third-party integration (Email/SMS provider)
  console.log(`[MOCK ${channel.toUpperCase()}] -> ${target}: ${message}`);
}
