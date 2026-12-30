import { Router } from 'express';
import mongoose from 'mongoose';
import { Category, Image, Product } from '../models.js';
import { getSettings } from '../site.js';
import { ApiError, wrap } from '../util.js';

const r = Router();
r.get('/health', (req, res) => res.json({ ok: mongoose.connection.readyState === 1 }));

r.get('/site', wrap(async (req, res) => {
  const [settings, categories] = await Promise.all([
    getSettings(), Category.find({ active: true }).sort('sort name').select('name image sort active').lean(),
  ]);
  const products = await Product.find({ active: true, category: { $in: categories.map((c) => c._id) } })
    .sort('sort name').select('-createdAt -updatedAt -__v').lean();
  res.set('Cache-Control', 'no-cache').json({ settings, categories, products });
}));

r.get('/images/:id', wrap(async (req, res) => {
  if (!mongoose.isValidObjectId(req.params.id)) throw new ApiError(404, 'Image not found');
  const img = await Image.findById(req.params.id);
  if (!img) throw new ApiError(404, 'Image not found');
  res.set({
    'Content-Type': img.mime, 'Cache-Control': 'public, max-age=31536000, immutable',
    'Cross-Origin-Resource-Policy': 'cross-origin',
  }).send(img.data);
}));
export default r;
