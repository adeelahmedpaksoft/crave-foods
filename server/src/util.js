import jwt from 'jsonwebtoken';
import { User } from './models.js';

export class ApiError extends Error {
  constructor(status, message) { super(message); this.status = status; }
}
export const wrap = (fn) => (req, res, next) => Promise.resolve(fn(req, res, next)).catch(next);

// Only plain strings reach the database, which blocks query-operator injection.
export const str = (v, max = 500) => (typeof v === 'string' || typeof v === 'number' ? String(v).trim().slice(0, max) : '');

/** 0322-5602050, +92 322 5602050 and 923225602050 all become 03225602050 */
export function normalPhone(v) {
  let d = str(v, 30).replace(/\D/g, '');
  if (d.startsWith('0092')) d = d.slice(4);
  else if (d.startsWith('92') && d.length >= 12) d = d.slice(2);
  if (d.length === 10 && d[0] !== '0') d = `0${d}`;
  return d;
}
export const validPhone = (p) => /^0\d{9,10}$/.test(p);

export const signToken = (u) => jwt.sign({ id: u._id, v: u.tokenVersion }, process.env.JWT_SECRET, {
  expiresIn: u.role === 'admin' ? '12h' : '60d',
});

async function readUser(req) {
  const token = (req.headers.authorization || '').replace(/^Bearer /, '');
  if (!token) return null;
  try {
    const { id, v } = jwt.verify(token, process.env.JWT_SECRET, { algorithms: ['HS256'] });
    const user = await User.findById(id);
    return user && user.tokenVersion === v ? user : null;
  } catch (e) {
    if (e instanceof jwt.JsonWebTokenError) return null;
    throw e;
  }
}
export const optionalUser = wrap(async (req, res, next) => { req.user = await readUser(req); next(); });
export const requireUser = wrap(async (req, res, next) => {
  req.user = await readUser(req);
  if (!req.user) throw new ApiError(401, 'Please log in again');
  next();
});
export const requireAdmin = wrap(async (req, res, next) => {
  req.user = await readUser(req);
  if (!req.user) throw new ApiError(401, 'Please log in again');
  if (req.user.role !== 'admin') throw new ApiError(403, 'Admins only');
  next();
});
