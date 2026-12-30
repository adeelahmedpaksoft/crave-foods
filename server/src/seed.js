import bcrypt from 'bcryptjs';
import { Category, Product, Settings, User } from './models.js';
import * as data from './seedData.js';

/** Runs on every start, but only fills an empty database. */
export async function seed() {
  if (!await Settings.exists({ key: 'site' })) {
    if (!await Category.exists({})) await Category.insertMany(data.categories);
    if (!await Product.exists({})) await Product.insertMany(data.products);
    await Settings.create({ key: 'site', data: data.settings });
    console.log('Menu and website content added');
  }
  if (!await User.exists({ role: 'admin' })) {
    const email = (process.env.ADMIN_EMAIL || '').trim().toLowerCase(), password = process.env.ADMIN_PASSWORD || '';
    if (!email || password.length < 8) return console.warn('No admin yet: set ADMIN_EMAIL and ADMIN_PASSWORD (8+ characters), then restart');
    await User.create({ name: 'Admin', email, passwordHash: await bcrypt.hash(password, 10), role: 'admin' });
    console.log(`Admin created: ${email}`);
  }
}
