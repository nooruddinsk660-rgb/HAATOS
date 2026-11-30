import { scryptSync, randomBytes, timingSafeEqual } from 'node:crypto';
import jwt from 'jsonwebtoken';
import rateLimit from 'express-rate-limit';
import type { User } from '@shared/types';
import type { Store } from '../core/store';
import { config } from '../config';

export const hashPassword = (pw: string) => { const salt = randomBytes(16).toString('hex'); return `${salt}:${scryptSync(pw, salt, 32).toString('hex')}`; };
export function verifyPassword(user: User, pw: string) {
  if (!user.passwordHash) return false; const [salt, hash] = user.passwordHash.split(':'); if (!salt || !hash) return false;
  const a = Buffer.from(hash, 'hex'); const b = scryptSync(pw, salt, 32); return a.length === b.length && timingSafeEqual(a, b);
}
export const ensurePasswords = (store: Store) => { let changed = false; for (const u of store.db.users) if (!u.passwordHash) { u.passwordHash = hashPassword(config.demoPassword); changed = true; } if (changed) store.commit(); };
export const signToken = (u: User) => jwt.sign({ sub: u.id, role: u.role }, config.jwtSecret, { expiresIn: '8h' });
export function authenticate(token: string | null | undefined, store: Store): User | null {
  if (!token) return null;
  try { const p = jwt.verify(token, config.jwtSecret) as { sub: string }; return store.db.users.find((u) => u.id === p.sub) ?? null; } catch { return null; }
}
export const loginLimiter = rateLimit({ windowMs: 60_000, limit: 10, standardHeaders: true, legacyHeaders: false, message: { error: 'Too many sign-in attempts. Please wait a minute.' } });
export const publicWriteLimiter = rateLimit({ windowMs: 60_000, limit: 30, standardHeaders: true, legacyHeaders: false, message: { error: 'Too many requests. Please slow down.' } });
export const generalLimiter = rateLimit({ windowMs: 60_000, limit: 600, standardHeaders: true, legacyHeaders: false });
