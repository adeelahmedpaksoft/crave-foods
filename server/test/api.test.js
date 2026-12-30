// Needs a throwaway MongoDB: TEST_MONGODB_URI=mongodb://127.0.0.1:27017/crave_test npm test
import test from 'node:test';
import assert from 'node:assert/strict';
import mongoose from 'mongoose';
import sharp from 'sharp';

const uri = process.env.TEST_MONGODB_URI;
if (!uri?.includes('test')) throw new Error('Set TEST_MONGODB_URI to a database with "test" in its name; it gets wiped');
Object.assign(process.env, { JWT_SECRET: 'x'.repeat(40), ADMIN_EMAIL: 'admin@example.com', ADMIN_PASSWORD: 'test-admin-pass', CLIENT_URL: 'http://localhost:5173' });
const { default: app } = await import('../src/app.js');
const { seed } = await import('../src/seed.js');
await mongoose.connect(uri); await mongoose.connection.dropDatabase(); await seed();
await Promise.all(Object.values(mongoose.models).map((m) => m.syncIndexes()));
const server = app.listen(0), base = () => `http://127.0.0.1:${server.address().port}/api`;
const call = async (path, { method = 'GET', body, token, form } = {}) => {
  const res = await fetch(base() + path, { method, headers: { ...(body && { 'Content-Type': 'application/json' }), ...(token && { Authorization: `Bearer ${token}` }) }, body: form || (body && JSON.stringify(body)) });
  return { status: res.status, res, data: await res.clone().json().catch(() => null) };
};
let site, admin, first;
const key = (n) => `test-key-0000000000-${n}`;
const order = (n, extra) => ({ clientKey: key(n), name: 'Ali', phone: '+92 300 1234567', type: 'delivery', address: 'Street 1, Gujrat', items: [{ product: site.products[0]._id, qty: 2, price: 1 }], ...extra });

test('menu has every item from the poster', async () => {
  site = (await call('/site')).data;
  site.products.sort((a, b) => (b.name === 'Regular Burger') - (a.name === 'Regular Burger'));
  assert.equal(site.categories.length, 9); assert.equal(site.products.length, 38);
});
test('guest can order, price comes from the database, retry does not double', async () => {
  const a = await call('/orders', { method: 'POST', body: order(1) }); first = a.data.order;
  assert.equal(a.status, 201); assert.equal(first.total, 340);
  const b = await call('/orders', { method: 'POST', body: order(1) });
  assert.equal(b.data.order.number, first.number);
  const both = await Promise.all([1, 2, 3].map(() => call('/orders', { method: 'POST', body: order(2) })));
  assert.equal(new Set(both.map((x) => x.data.order.number)).size, 1);
});
test('bad orders are refused', async () => {
  for (const x of [{ phone: '12' }, { name: '' }, { address: '' }, { items: [] }, { items: [{ product: site.products[0]._id, qty: -1 }] }, { type: 'pickup', branch: 'Nowhere' }])
    assert.ok([400, 409].includes((await call('/orders', { method: 'POST', body: order(9, x) })).status));
});
test('tracking needs the right phone', async () => {
  assert.equal((await call('/orders/track', { method: 'POST', body: { number: first.number, phone: '03001234567' } })).status, 200);
  assert.equal((await call('/orders/track', { method: 'POST', body: { number: first.number, phone: '03009999999' } })).status, 404);
  assert.equal((await call('/orders/track', { method: 'POST', body: { number: first.number, phone: { $ne: '' } } })).status, 404);
});
test('customer account works and cannot open the admin panel', async () => {
  const body = { name: 'Sara', phone: '0322 1111111', password: 'secret-pass' };
  const a = await call('/auth/register', { method: 'POST', body }); assert.equal(a.status, 201);
  assert.equal((await call('/auth/register', { method: 'POST', body })).status, 409);
  assert.equal((await call('/auth/register', { method: 'POST', body: { ...body, phone: '03222222222' } })).status, 201);
  const l = await call('/auth/login', { method: 'POST', body: { login: '03221111111', password: 'secret-pass' } });
  assert.equal(l.status, 200);
  assert.equal((await call('/auth/login', { method: 'POST', body: { login: '03221111111', password: 'nope' } })).status, 401);
  await call('/orders', { method: 'POST', body: order(3), token: l.data.token });
  assert.equal((await call('/auth/orders', { token: l.data.token })).data.orders.length, 1);
  assert.equal((await call('/admin/orders', { token: l.data.token })).status, 403);
  assert.equal((await call('/admin/orders')).status, 401);
});
test('admin edits orders, menu, texts and images', async () => {
  admin = (await call('/auth/login', { method: 'POST', body: { login: 'admin@example.com', password: 'test-admin-pass' } })).data.token;
  const list = (await call('/admin/orders', { token: admin })).data; assert.equal(list.total, 3);
  assert.equal((await call(`/admin/orders/${list.orders[0]._id}`, { method: 'PATCH', token: admin, body: { status: 'confirmed' } })).data.order.status, 'confirmed');
  assert.equal((await call('/admin/stats', { token: admin })).data.today.orders, 3);
  const form = new FormData(); form.append('image', new Blob([await sharp({ create: { width: 50, height: 50, channels: 3, background: 'red' } }).png().toBuffer()]), 'a.png');
  const up = await call('/admin/images', { method: 'POST', token: admin, form }); assert.equal(up.status, 201);
  const shown = await fetch(base() + up.data.url.replace('/api', '')); assert.equal(shown.headers.get('content-type'), 'image/webp');
  const bad = new FormData(); bad.append('image', new Blob(['<script>']), 'a.png');
  assert.equal((await call('/admin/images', { method: 'POST', token: admin, form: bad })).status, 400);
  const p = site.products[0];
  assert.equal((await call(`/admin/products/${p._id}`, { method: 'PUT', token: admin, body: { price: 200, image: up.data.url, options: [{ name: 'Size', required: true, choices: [{ name: 'Large', price: 50 }] }] } })).data.item.price, 200);
  assert.equal((await call('/admin' + up.data.url.replace('/api', ''), { method: 'DELETE', token: admin })).status, 409);
  assert.equal((await call('/orders', { method: 'POST', body: order(4) })).status, 409);
  assert.equal((await call('/orders', { method: 'POST', body: order(5, { items: [{ product: p._id, qty: 1, options: [{ group: 'Size', choice: 'Large' }] }] }) })).data.order.total, 250);
  assert.equal((await call(`/admin/categories/${site.categories[0]._id}`, { method: 'DELETE', token: admin })).status, 409);
  await call('/admin/settings/ordering', { method: 'PUT', token: admin, body: { value: { ...site.settings.ordering, open: false } } });
  assert.equal((await call('/site')).data.settings.ordering.open, false);
  assert.equal((await call('/orders', { method: 'POST', body: order(6) })).status, 409);
  assert.equal((await call('/admin/customers', { token: admin })).data.customers.length, 2);
});
test('done', async () => { server.close(); await mongoose.disconnect(); });
