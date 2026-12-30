// Admin password bhool jayen to: .env mein ADMIN_EMAIL aur naya ADMIN_PASSWORD likh kar "npm run reset-admin"
import 'dotenv/config';
import bcrypt from 'bcryptjs';
import mongoose from 'mongoose';
import { User } from '../src/models.js';

const email = (process.env.ADMIN_EMAIL || '').trim().toLowerCase(), password = process.env.ADMIN_PASSWORD || '';
if (!email || password.length < 8) { console.error('Set ADMIN_EMAIL and ADMIN_PASSWORD (8+ characters) in .env'); process.exit(1); }
await mongoose.connect(process.env.MONGODB_URI);
await User.updateOne({ email }, { $set: { role: 'admin', passwordHash: await bcrypt.hash(password, 10) }, $inc: { tokenVersion: 1 }, $setOnInsert: { name: 'Admin' } }, { upsert: true });
console.log(`Admin password updated for ${email}`);
await mongoose.disconnect();
