import { Router } from 'express';
import bcrypt from 'bcryptjs';
import mongoose from 'mongoose';
import multer from 'multer';
import sharp from 'sharp';
import { Category, Image, Order, ORDER_STATUSES, Product, Settings, User } from '../models.js';
import { getSettings } from '../site.js';
import { ApiError, requireAdmin, str, wrap } from '../util.js';
import { checkPassword } from './auth.js';

const r = Router();
r.use(requireAdmin);
r.param('id', (req, res, next, id) => next(mongoose.isValidObjectId(id) ? undefined : new ApiError(404, 'Not found')));

/* ---------- dashboard ---------- */
r.get('/stats', wrap(async (req, res) => {
  // Pakistan is UTC+5 all year
  const day = 864e5, today = new Date(Math.floor((Date.now() + 5 * 36e5) / day) * day - 5 * 36e5);
  const sum = async (from) => (await Order.aggregate([
    { $match: { createdAt: { $gte: from }, status: { $ne: 'cancelled' } } },
    { $group: { _id: null, orders: { $sum: 1 }, sales: { $sum: '$total' } } },
  ]))[0] || { orders: 0, sales: 0 };
  const [t, month, pending, customers, products, top] = await Promise.all([
    sum(today), sum(new Date(today - 29 * day)), Order.countDocuments({ status: 'new' }),
    User.countDocuments({ role: 'customer' }), Product.countDocuments(),
    Order.aggregate([
      { $match: { status: { $ne: 'cancelled' }, createdAt: { $gte: new Date(today - 29 * day) } } }, { $unwind: '$items' },
      { $group: { _id: '$items.name', qty: { $sum: '$items.qty' }, sales: { $sum: '$items.total' } } },
      { $sort: { qty: -1 } }, { $limit: 8 },
    ]),
  ]);
  res.json({ today: t, month, pending, customers, products, top });
}));

/* ---------- orders ---------- */
r.get('/orders', wrap(async (req, res) => {
  const q = {}, status = str(req.query.status), text = str(req.query.q, 60), page = Math.max(1, parseInt(req.query.page, 10) || 1);
  if (ORDER_STATUSES.includes(status)) q.status = status;
  if (text) {
    const rx = new RegExp(text.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'i');
    q.$or = [{ number: rx }, { 'customer.name': rx }, { 'customer.phone': rx }];
  }
  const [orders, total, pending] = await Promise.all([
    Order.find(q).sort('-createdAt').skip((page - 1) * 30).limit(30).lean(), Order.countDocuments(q), Order.countDocuments({ status: 'new' }),
  ]);
  res.json({ orders, total, pending, pages: Math.ceil(total / 30) });
}));
r.patch('/orders/:id', wrap(async (req, res) => {
  const status = str(req.body.status);
  if (!ORDER_STATUSES.includes(status)) throw new ApiError(400, 'Unknown status');
  const order = await Order.findByIdAndUpdate(req.params.id, { status, $push: { history: { status, at: new Date() } } }, { returnDocument: 'after' });
  if (!order) throw new ApiError(404, 'Order not found');
  res.json({ order });
}));
r.delete('/orders/:id', wrap(async (req, res) => { await Order.findByIdAndDelete(req.params.id); res.json({ ok: true }); }));

/* ---------- menu ---------- */
const pick = (body, fields) => Object.fromEntries(fields.filter((f) => body[f] !== undefined).map((f) => [f, body[f]]));
function crud(path, Model, fields, beforeDelete) {
  r.get(path, wrap(async (req, res) => res.json({ items: await Model.find().sort('sort name').lean() })));
  r.post(path, wrap(async (req, res) => res.status(201).json({ item: await Model.create(pick(req.body, fields)) })));
  r.put(`${path}/:id`, wrap(async (req, res) => {
    const doc = await Model.findById(req.params.id);
    if (!doc) throw new ApiError(404, 'Not found');
    doc.set(pick(req.body, fields)); await doc.save();
    res.json({ item: doc });
  }));
  r.delete(`${path}/:id`, wrap(async (req, res) => {
    await beforeDelete?.(req.params.id);
    await Model.findByIdAndDelete(req.params.id);
    res.json({ ok: true });
  }));
}
crud('/categories', Category, ['name', 'image', 'sort', 'active'], async (id) => {
  const n = await Product.countDocuments({ category: id });
  if (n) throw new ApiError(409, `This category has ${n} items. Move or delete them first.`);
});
crud('/products', Product, ['name', 'description', 'price', 'oldPrice', 'image', 'category', 'options', 'bestSeller', 'topDeal', 'available', 'active', 'sort']);

/* ---------- site settings ---------- */
r.get('/settings', wrap(async (req, res) => res.json({ settings: await getSettings() })));
r.put('/settings/:section', wrap(async (req, res) => {
  const section = req.params.section, current = await getSettings();
  if (!Object.hasOwn(current, section)) throw new ApiError(404, 'Unknown section');
  const value = req.body.value;
  if (value === null || typeof value !== 'object' || Array.isArray(value) !== Array.isArray(current[section])) throw new ApiError(400, 'Wrong data');
  await Settings.updateOne({ key: 'site' }, { $set: { [`data.${section}`]: value } }, { upsert: true });
  res.json({ settings: await getSettings() });
}));

/* ---------- images ---------- */
const upload = multer({ storage: multer.memoryStorage(), limits: { fileSize: 8 * 1024 * 1024, files: 1 } });
r.get('/images', wrap(async (req, res) => res.json({ images: await Image.find().sort('-createdAt').select('name size createdAt').lean() })));
r.post('/images', upload.single('image'), wrap(async (req, res) => {
  if (!req.file) throw new ApiError(400, 'Please choose an image');
  let data;
  try {
    // re-encoding shrinks phone photos and drops anything that is not a real image
    data = await sharp(req.file.buffer, { limitInputPixels: 60e6 }).rotate().resize(1200, 1200, { fit: 'inside', withoutEnlargement: true }).webp({ quality: 82 }).toBuffer();
  } catch { throw new ApiError(400, 'This file is not a usable image. Use JPG, PNG or WebP.'); }
  const img = await Image.create({ name: str(req.file.originalname, 120), mime: 'image/webp', size: data.length, data });
  res.status(201).json({ url: `/api/images/${img._id}` });
}));
r.delete('/images/:id', wrap(async (req, res) => {
  const url = `/api/images/${req.params.id}`;
  const used = await Product.exists({ image: url }) || await Category.exists({ image: url }) || JSON.stringify(await getSettings()).includes(url);
  if (used) throw new ApiError(409, 'This image is in use on the website');
  await Image.findByIdAndDelete(req.params.id);
  res.json({ ok: true });
}));

/* ---------- customers ---------- */
r.get('/customers', wrap(async (req, res) => {
  const customers = await User.aggregate([
    { $match: { role: 'customer' } }, { $sort: { createdAt: -1 } }, { $limit: 500 },
    { $lookup: { from: 'orders', localField: '_id', foreignField: 'user', pipeline: [{ $match: { status: { $ne: 'cancelled' } } }, { $project: { total: 1 } }], as: 'o' } },
    { $project: { name: 1, phone: 1, email: 1, address: 1, createdAt: 1, orders: { $size: '$o' }, spent: { $sum: '$o.total' } } },
  ]);
  res.json({ customers });
}));
r.put('/customers/:id/password', wrap(async (req, res) => {
  const passwordHash = await bcrypt.hash(checkPassword(req.body.password), 10);
  const u = await User.findOneAndUpdate({ _id: req.params.id, role: 'customer' }, { passwordHash, $inc: { tokenVersion: 1 } });
  if (!u) throw new ApiError(404, 'Customer not found');
  res.json({ ok: true });
}));
export default r;
