import { Router } from 'express';
import crypto from 'node:crypto';
import { rateLimit } from 'express-rate-limit';
import mongoose from 'mongoose';
import { Category, Order, Product } from '../models.js';
import { getSettings } from '../site.js';
import { ApiError, normalPhone, optionalUser, str, validPhone, wrap } from '../util.js';

const r = Router();
const limit = (n) => rateLimit({ windowMs: 10 * 60e3, limit: n, standardHeaders: true, legacyHeaders: false, message: { error: 'Too many requests. Please wait a few minutes.' } });
const view = ({ number, type, address, branch, items, subtotal, deliveryFee, total, status, history, createdAt, customer }) =>
  ({ number, type, address, branch, items, subtotal, deliveryFee, total, status, history, createdAt, customer: { name: customer.name } });

/** Prices always come from the database, never from the browser. */
async function priceItems(raw) {
  if (!Array.isArray(raw) || !raw.length) throw new ApiError(400, 'Your cart is empty');
  if (raw.length > 60) throw new ApiError(400, 'Too many items in one order');
  const ids = raw.map((i) => str(i?.product, 24)).filter((i) => mongoose.isValidObjectId(i));
  const [found, live] = await Promise.all([Product.find({ _id: { $in: ids }, active: true }).lean(), Category.find({ active: true }).distinct('_id')]);
  const liveIds = new Set(live.map(String));
  const byId = new Map(found.filter((p) => liveIds.has(String(p.category))).map((p) => [String(p._id), p]));
  return raw.map((line) => {
    const p = byId.get(str(line?.product, 24));
    if (!p) throw new ApiError(409, 'An item in your cart is no longer on the menu. Please remove it.');
    if (!p.available) throw new ApiError(409, `${p.name} is sold out. Please remove it.`);
    const qty = Number(line.qty);
    if (!Number.isInteger(qty) || qty < 1 || qty > 99) throw new ApiError(400, 'Quantity must be from 1 to 99');
    const picked = Array.isArray(line.options) ? line.options : [];
    const options = [];
    for (const g of p.options || []) {
      const want = str(picked.find((o) => o?.group === g.name)?.choice, 120);
      const c = g.choices.find((x) => x.name === want);
      if (!c && (g.required || want)) throw new ApiError(409, `Please choose "${g.name}" again for ${p.name}`);
      if (c) options.push({ group: g.name, choice: c.name, price: c.price });
    }
    const unitPrice = p.price + options.reduce((s, o) => s + o.price, 0);
    return { product: p._id, name: p.name, image: p.image, options, unitPrice, qty, total: unitPrice * qty };
  });
}

r.post('/', limit(30), optionalUser, wrap(async (req, res) => {
  const b = req.body, clientKey = str(b.clientKey, 60);
  if (clientKey.length < 16) throw new ApiError(400, 'Order key is missing');
  const old = await Order.findOne({ clientKey });
  if (old) return res.json({ order: view(old) });

  const { ordering, branches } = await getSettings();
  if (!ordering.open) throw new ApiError(409, ordering.closedMessage || 'We are closed right now');
  const type = b.type === 'pickup' ? 'pickup' : 'delivery';
  if (!ordering[type]) throw new ApiError(409, `${type === 'pickup' ? 'Pickup' : 'Delivery'} is not available right now`);
  const source = ['app', 'whatsapp'].includes(b.source) ? b.source : 'website';
  if (!ordering[source === 'whatsapp' ? 'whatsappOrders' : 'websiteOrders']) throw new ApiError(409, 'This way of ordering is turned off right now');

  const name = str(b.name, 80), phone = normalPhone(b.phone), address = str(b.address, 400);
  if (!name) throw new ApiError(400, 'Please enter your name');
  if (!validPhone(phone)) throw new ApiError(400, 'Please enter a valid phone number, like 0300 1234567');
  if (type === 'delivery' && address.length < 5) throw new ApiError(400, 'Please enter your full address');
  const branch = str(b.branch, 120);
  if (type === 'pickup' && !branches.some((x) => x.name === branch)) throw new ApiError(400, 'Please choose a branch');

  const items = await priceItems(b.items);
  const subtotal = items.reduce((s, i) => s + i.total, 0);
  const min = Number(ordering.minOrder) || 0, free = Number(ordering.freeDeliveryAbove) || 0;
  if (subtotal < min) throw new ApiError(400, `Minimum order is Rs ${min}`);
  const deliveryFee = type === 'pickup' || (free && subtotal >= free) ? 0 : Number(ordering.deliveryFee) || 0;

  const doc = {
    clientKey, user: req.user?._id, customer: { name, phone, altPhone: normalPhone(b.altPhone) }, type,
    address: type === 'delivery' ? address : '', branch: type === 'pickup' ? branch : '', note: str(b.note, 500),
    items, subtotal, deliveryFee, total: subtotal + deliveryFee, source, history: [{ status: 'new', at: new Date() }],
  };
  for (let i = 0; ; i++) {
    try {
      const order = await Order.create({ ...doc, number: `CR${crypto.randomInt(100000, 1000000)}` });
      return res.status(201).json({ order: view(order) });
    } catch (e) {
      if (e.code !== 11000 || i > 5) throw e;
      const same = await Order.findOne({ clientKey }); // two copies of the same request
      if (same) return res.json({ order: view(same) });
    }
  }
}));

r.post('/track', limit(120), wrap(async (req, res) => {
  const order = await Order.findOne({ number: str(req.body.number, 12).toUpperCase(), 'customer.phone': normalPhone(req.body.phone) });
  if (!order) throw new ApiError(404, 'No order found with this number and phone');
  res.json({ order: view(order) });
}));
export default r;
