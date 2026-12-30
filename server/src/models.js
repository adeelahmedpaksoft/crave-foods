import mongoose from 'mongoose';
const { Schema, model } = mongoose;

export const ORDER_STATUSES = ['new', 'confirmed', 'preparing', 'on_the_way', 'ready', 'completed', 'cancelled'];

export const Category = model('Category', new Schema({
  name: { type: String, required: true, trim: true, maxlength: 80 },
  image: { type: String, default: '' },
  sort: { type: Number, default: 0 },
  active: { type: Boolean, default: true },
}, { timestamps: true }));

const choice = new Schema({
  name: { type: String, required: true, trim: true },
  price: { type: Number, default: 0, min: 0 },
}, { _id: false });

const optionGroup = new Schema({
  name: { type: String, required: true, trim: true },
  required: { type: Boolean, default: false },
  choices: [choice],
}, { _id: false });

export const Product = model('Product', new Schema({
  name: { type: String, required: true, trim: true, maxlength: 120 },
  description: { type: String, default: '', maxlength: 1000 },
  price: { type: Number, required: true, min: 0 },
  oldPrice: { type: Number, default: 0, min: 0 },
  image: { type: String, default: '' },
  category: { type: Schema.Types.ObjectId, ref: 'Category', required: true, index: true },
  options: [optionGroup],
  bestSeller: { type: Boolean, default: false },
  topDeal: { type: Boolean, default: false },
  available: { type: Boolean, default: true },
  active: { type: Boolean, default: true },
  sort: { type: Number, default: 0 },
}, { timestamps: true }));

const userSchema = new Schema({
  name: { type: String, required: true, trim: true, maxlength: 80 },
  // unset (not empty) when missing, so the sparse unique indexes work
  phone: { type: String, unique: true, sparse: true },
  email: { type: String, unique: true, sparse: true, lowercase: true, trim: true },
  address: { type: String, default: '', maxlength: 400 },
  passwordHash: { type: String, required: true, select: false },
  role: { type: String, enum: ['customer', 'admin'], default: 'customer' },
  tokenVersion: { type: Number, default: 0 },
}, { timestamps: true });
export const User = model('User', userSchema);

export const Order = model('Order', new Schema({
  number: { type: String, unique: true, required: true },
  // sent by the client so a retried request never creates a second order
  clientKey: { type: String, unique: true, required: true },
  user: { type: Schema.Types.ObjectId, ref: 'User', index: true },
  customer: { name: String, phone: { type: String, index: true }, altPhone: String },
  type: { type: String, enum: ['delivery', 'pickup'], required: true },
  address: { type: String, default: '' },
  branch: { type: String, default: '' },
  note: { type: String, default: '' },
  items: [new Schema({
    product: Schema.Types.ObjectId, name: String, image: String,
    options: [new Schema({ group: String, choice: String, price: Number }, { _id: false })],
    unitPrice: Number, qty: Number, total: Number,
  }, { _id: false })],
  subtotal: Number, deliveryFee: Number, total: Number,
  payment: { type: String, default: 'cash' },
  source: { type: String, enum: ['website', 'app', 'whatsapp'], default: 'website' },
  status: { type: String, enum: ORDER_STATUSES, default: 'new', index: true },
  history: [new Schema({ status: String, at: Date }, { _id: false })],
}, { timestamps: true }));
Order.schema.index({ createdAt: -1 });

// Every editable text, colour, banner and page lives in this single document.
export const Settings = model('Settings', new Schema({
  key: { type: String, unique: true },
  data: { type: Schema.Types.Mixed, default: {} },
}, { timestamps: true, minimize: false }));

// Uploads are kept in MongoDB because Render's free disk is wiped on every restart.
export const Image = model('Image', new Schema({
  name: String,
  mime: { type: String, required: true },
  size: Number,
  data: { type: Buffer, required: true },
}, { timestamps: true }));
