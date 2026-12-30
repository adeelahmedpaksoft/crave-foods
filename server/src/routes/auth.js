import { Router } from 'express';
import bcrypt from 'bcryptjs';
import { rateLimit } from 'express-rate-limit';
import { Order, User } from '../models.js';
import { ApiError, normalPhone, requireUser, signToken, str, validPhone, wrap } from '../util.js';

const r = Router();
const limiter = rateLimit({ windowMs: 15 * 60e3, limit: 30, standardHeaders: true, legacyHeaders: false, message: { error: 'Too many tries. Please wait 15 minutes.' } });
const view = (u) => ({ id: u._id, name: u.name, phone: u.phone || '', email: u.email || '', address: u.address, role: u.role });
const DUMMY = bcrypt.hashSync('not-a-real-password', 10);
export const emailOk = (e) => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(e);
export function checkPassword(p) {
  // bcrypt only reads 72 bytes
  if (typeof p !== 'string' || p.length < 8 || Buffer.byteLength(p) > 72) throw new ApiError(400, 'Password must be 8 to 72 characters');
  return p;
}

r.post('/register', limiter, wrap(async (req, res) => {
  const name = str(req.body.name, 80), phone = normalPhone(req.body.phone), email = str(req.body.email, 120).toLowerCase();
  if (!name) throw new ApiError(400, 'Please enter your name');
  if (!validPhone(phone)) throw new ApiError(400, 'Please enter a valid phone number, like 0300 1234567');
  if (email && !emailOk(email)) throw new ApiError(400, 'Please enter a valid email');
  const passwordHash = await bcrypt.hash(checkPassword(req.body.password), 10);
  const user = await User.create({ name, phone, ...(email && { email }), passwordHash });
  res.status(201).json({ token: signToken(user), user: view(user) });
}));

r.post('/login', limiter, wrap(async (req, res) => {
  const login = str(req.body.login, 120).toLowerCase();
  const user = login && await User.findOne(login.includes('@') ? { email: login } : { phone: normalPhone(login) }).select('+passwordHash');
  const ok = await bcrypt.compare(str(req.body.password, 200), user?.passwordHash || DUMMY);
  if (!user || !ok) throw new ApiError(401, 'Phone/email or password is wrong');
  res.json({ token: signToken(user), user: view(user) });
}));

r.get('/me', requireUser, (req, res) => res.json({ user: view(req.user) }));

r.put('/me', requireUser, wrap(async (req, res) => {
  const u = req.user;
  const phone = normalPhone(req.body.phone), email = str(req.body.email, 120).toLowerCase();
  u.name = str(req.body.name, 80) || u.name;
  if (phone && !validPhone(phone)) throw new ApiError(400, 'Please enter a valid phone number');
  if (email && !emailOk(email)) throw new ApiError(400, 'Please enter a valid email');
  if (!phone && !email) throw new ApiError(400, 'Phone or email is needed to log in');
  u.phone = phone || undefined; u.email = email || undefined;
  u.address = str(req.body.address, 400);
  await u.save();
  res.json({ user: view(u) });
}));

r.put('/password', limiter, requireUser, wrap(async (req, res) => {
  const u = await User.findById(req.user._id).select('+passwordHash');
  if (!await bcrypt.compare(str(req.body.current, 200), u.passwordHash)) throw new ApiError(400, 'Current password is wrong');
  u.passwordHash = await bcrypt.hash(checkPassword(req.body.password), 10);
  u.tokenVersion += 1; // logs out other devices
  await u.save();
  res.json({ token: signToken(u) });
}));

r.get('/orders', requireUser, wrap(async (req, res) => {
  res.json({ orders: await Order.find({ user: req.user._id }).sort('-createdAt').limit(50).select('-clientKey').lean() });
}));

r.delete('/me', requireUser, wrap(async (req, res) => {
  if (req.user.role === 'admin') throw new ApiError(400, 'An admin account cannot be deleted here');
  await Order.updateMany({ user: req.user._id }, { $unset: { user: 1 } });
  await req.user.deleteOne();
  res.json({ ok: true });
}));
export default r;
