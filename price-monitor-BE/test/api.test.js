const { test, before, after, beforeEach } = require('node:test');
const assert = require('node:assert/strict');
const { start, stop } = require('./helper');
const { today, addDays, weekday } = require('../src/offers/dates');
const email = require('../src/services/emailService');
const { channels } = require('../src/notify/channels');
const jobs = require('../src/notify/jobs');
const service = require('../src/offers/service');
const http = require('../src/offers/http');
const Offer = require('../src/models/Offer');
const User = require('../src/models/User');
const Reminder = require('../src/models/Reminder');
const Category = require('../src/models/Category');
const Product = require('../src/models/Product');

let api, me, other, admin, sent = [], n = 0;
const T = today();
const as = (u, method, url, body) => { const r = api[method](`/api${url}`).set('Authorization', `Bearer ${u.token}`); return body ? r.send(body) : r; };
const signup = async (name, role) => {
  const r = await api.post('/api/auth/register').send({ name, email: `${name}@example.com`, password: 'password1', role: 'admin' });
  assert.equal(r.status, 201); assert.equal(r.body.user.role, 'user', 'role in the request is ignored');
  if (role) await User.updateOne({ _id: r.body.user.id }, { role });
  return { ...r.body.user, token: r.body.token };
};
const offer = o => Offer.create({ source: 'hnb', externalId: `x${++n}`, bankId: 'hnb', bank: 'HNB', merchant: 'Keells', merchantKey: 'keells', title: '20% off', discountType: 'percent', discountValue: 20, category: 'supermarket', cardTypes: ['credit'], validTo: addDays(T, 30), ...o });
const HNB = { bankId: 'hnb', type: 'credit', network: 'visa', tier: '' }, BOC = { bankId: 'boc', type: 'debit', network: 'mastercard', tier: '' };

before(async () => {
  api = await start();
  channels.email.ready = () => true; channels.sms.ready = () => true;
  channels.email.send = async (u, m) => { sent.push({ via: 'email', to: u.email, m }); };
  channels.sms.send = async (u, m) => { sent.push({ via: 'sms', to: u.phone, text: m.text }); };
  email.sendEmail = async m => { sent.push({ via: 'raw', ...m }); };
  me = await signup('nimali'); other = await signup('kasun'); admin = await signup('boss', 'admin');
  await as(me, 'post', '/cards', HNB).expect(201); await as(me, 'post', '/cards', BOC).expect(201);
});
after(stop);
beforeEach(async () => { sent = []; await Offer.deleteMany({}); await Reminder.deleteMany({}); });

test('accounts: sign in, bad input, operator injection', async () => {
  await api.post('/api/auth/login').send({ email: 'NIMALI@example.com', password: 'password1' }).expect(200);
  await api.post('/api/auth/login').send({ email: { $gt: '' }, password: 'password1' }).expect(400);
  await api.post('/api/auth/login').send({ email: 'nimali@example.com', password: 'wrong' }).expect(400);
  await api.post('/api/auth/register').send({ email: 'nimali@example.com', password: 'password1' }).expect(409);
  await api.post('/api/auth/register').send({ email: 'new@example.com', password: 'short' }).expect(400);
  await api.get('/api/offers').expect(401);
  const r = await as(me, 'get', '/auth/me').expect(200);
  for (const k of ['password', 'reset', 'phoneCode', 'tokenVersion']) assert.equal(k in r.body.user, false, k);
});

test('password reset: old password works until the link is used, link works once, sessions end', async () => {
  const u = await signup('resetme');
  await api.post('/api/auth/forgot-password').send({ email: 'nobody@example.com' }).expect(200); assert.equal(sent.length, 0);
  await api.post('/api/auth/forgot-password').send({ email: 'resetme@example.com' }).expect(200);
  const token = sent[0].data.link.split('#')[1];
  await api.post('/api/auth/login').send({ email: 'resetme@example.com', password: 'password1' }).expect(200);
  await api.post('/api/auth/reset-password').send({ token: { $ne: '' }, password: 'password2' }).expect(400);
  await api.post('/api/auth/reset-password').send({ token, password: 'password2' }).expect(200);
  await api.post('/api/auth/reset-password').send({ token, password: 'password3' }).expect(400);
  await as(u, 'get', '/auth/me').expect(401);
  await api.post('/api/auth/login').send({ email: 'resetme@example.com', password: 'password2' }).expect(200);
});

test('changing email or password needs the current password', async () => {
  await as(me, 'put', '/auth/update', { email: 'evil@example.com' }).expect(400);
  await as(me, 'put', '/auth/update', { password: 'password9' }).expect(400);
  await as(me, 'put', '/auth/update', { name: 'Nimali P', role: 'admin', phoneVerified: true }).expect(200);
  const u = await User.findById(me.id); assert.equal(u.role, 'user'); assert.equal(u.phoneVerified, false); assert.equal(u.name, 'Nimali P');
});

test('cards: only real combinations, no duplicates, no card numbers', async () => {
  await as(me, 'post', '/cards', HNB).expect(409);
  await as(me, 'post', '/cards', { ...HNB, bankId: 'nope' }).expect(400);
  await as(me, 'post', '/cards', { ...HNB, network: 'amex' }).expect(400);
  await as(me, 'post', '/cards', { bankId: 'amana', type: 'credit', network: 'visa' }).expect(400);
  await as(me, 'post', '/cards', { ...HNB, tier: 'gold', nickname: '4111 1111 1111 1111' }).expect(400);
  const r = await as(me, 'get', '/cards/catalog').expect(200); assert.equal(r.body.data.banks.length, 14);
});

test('offers: filters, matching and privacy', async () => {
  await offer({}); await offer({ bankId: 'ndb', bank: 'NDB' }); await offer({ validTo: addDays(T, -1) }); await offer({ active: false });
  await offer({ category: 'dining', merchant: 'Cafe (A+)', merchantKey: 'cafe a', weekdays: [(weekday(T) + 1) % 7] });
  await offer({ userId: other.id, source: 'custom:1' });
  const q = async s => (await as(me, 'get', `/offers?${s}`).expect(200)).body;
  assert.equal((await q('')).total, 3); assert.equal((await q('mine=1')).total, 2); assert.equal((await q('mine=1&today=1')).total, 1);
  assert.deepEqual((await q('mine=1')).categories, { supermarket: 1, dining: 1 });
  assert.equal((await q('q=(A%2B)')).total, 1); assert.equal((await q('category=dining')).data[0].bestDate, addDays(T, 1));
  assert.equal((await q('page=999')).page, 1); assert.equal((await q('bank[$ne]=x')).total, 3);
  const hidden = await Offer.findOne({ userId: other.id }); await as(me, 'get', `/offers/${hidden._id}`).expect(404);
  await as(me, 'get', '/offers/notanid').expect(404);
});

test('compare: best card for a bill, best day, and banks you do not have', async () => {
  await offer({ title: '20% off', maxDiscount: 1000 });
  await offer({ title: '15% off', bankId: 'boc', bank: 'BOC', cardTypes: ['debit'], discountValue: 15, validDates: [addDays(T, 2)], validFrom: addDays(T, 2), validTo: addDays(T, 2) });
  await offer({ title: '40% off', bankId: 'ndb', bank: 'NDB', discountValue: 40 });
  const r = (await as(me, 'get', '/offers/compare?merchant=Keells%20Super&amount=10000').expect(200)).body.data;
  assert.equal(r.best.title, '15% off'); assert.equal(r.best.saving, 1500); assert.equal(r.best.bestDate, addDays(T, 2));
  assert.equal(r.bestToday.saving, 1000); assert.equal(r.perCard.length, 2); assert.equal(r.otherBanks[0].bank, 'NDB');
  const small = (await as(me, 'get', '/offers/compare?merchant=keells&amount=1000')).body.data; assert.equal(small.best.title, '20% off');
  await as(me, 'get', '/offers/compare?merchant=').expect(400);
  await as(me, 'get', '/offers/compare?merchant=keells&date=2020-01-01').expect(400);
});

test('home and calendar', async () => {
  const o = await offer({ validTo: addDays(T, 2) }); await offer({ merchant: 'Shop B', merchantKey: 'shop b', validDates: [T], validFrom: T, validTo: T });
  const h = (await as(me, 'get', '/offers/home').expect(200)).body.data;
  assert.equal(h.myOffers, 2); assert.equal(h.picks.length, 2); assert.equal(h.onlyToday.length, 1); assert.equal(h.ending.length, 2);
  const m = addDays(T, 2).slice(0, 7), c = (await as(me, 'get', `/offers/calendar?month=${m}`).expect(200)).body.data;
  assert.equal(c.days.find(d => d.date === addDays(T, 2)).ending.top[0].merchant, o.merchant);
  await as(me, 'get', '/offers/calendar?month=2026-13').expect(400);
  const empty = (await as(other, 'get', '/offers/home').expect(200)).body.data; assert.equal(empty.cardCount, 0); assert.equal(empty.totalOffers, 2);
});

test('home reads the detail page before recommending an offer for today', async () => {
  const adapters = require('../src/offers/adapters'), real = adapters.hnb.detail, other = (new Date(`${T}T00:00:00Z`).getUTCDay() + 1) % 7;
  const name = ['Sundays', 'Mondays', 'Tuesdays', 'Wednesdays', 'Thursdays', 'Fridays', 'Saturdays'][other];
  const o = await offer({ source: 'hnb' });
  adapters.hnb.detail = async () => ({ text: `20% off for all cards. Valid on ${name}.` });
  try {
    const h = (await as(me, 'get', '/offers/home').expect(200)).body.data;
    assert.equal(h.picks.length, 0); assert.deepEqual([...(await Offer.findById(o._id)).weekdays], [other]);
  } finally { adapters.hnb.detail = real; }
});

test('saved offers are per person', async () => {
  const o = await offer({});
  await as(me, 'post', `/offers/${o._id}/save`).expect(200); await as(me, 'post', `/offers/${o._id}/save`).expect(200);
  assert.equal((await as(me, 'get', '/offers?saved=1')).body.total, 1); assert.equal((await as(other, 'get', '/offers?saved=1')).body.total, 0);
  await as(me, 'delete', `/offers/${o._id}/save`).expect(200); assert.equal((await as(me, 'get', '/offers?saved=1')).body.total, 0);
});

test('reminders: validated, sent once, and retried only on the channel that failed', async () => {
  const o = await offer({ minSpend: 5000, title: '20% <b>off</b>' }), later = addDays(T, 3);
  await as(me, 'post', '/reminders', { offerId: o.id, onDate: addDays(T, 60) }).expect(400);
  await as(me, 'post', '/reminders', { offerId: o.id, onDate: later, channels: ['sms'] }).expect(400);
  await as(me, 'post', '/reminders', { offerId: { $ne: null }, onDate: later }).expect(404);
  const r = await as(me, 'post', '/reminders', { offerId: o.id, onDate: later, daysBefore: 1 }).expect(201);
  await as(me, 'post', '/reminders', { offerId: o.id, onDate: later, daysBefore: 1 }).expect(201); assert.equal(await Reminder.countDocuments(), 1);
  assert.equal(new Date(r.body.data.sendAt).toISOString(), `${addDays(later, -1)}T02:30:00.000Z`, '08:00 in Colombo the day before');
  await as(other, 'delete', `/reminders/${r.body.data._id}`).expect(404);
  assert.deepEqual(await jobs.runReminders(), { sent: 0, failed: 0, missed: 0 });
  const due = new Date(Date.parse(r.body.data.sendAt) + 1000);
  await Promise.all([jobs.runReminders(due), jobs.runReminders(due), jobs.runReminders(due)]); assert.equal(sent.length, 1, 'three servers, one email');
  const html = email.buildTemplate(sent[0].m.email.type, sent[0].m.email.data).html; assert.ok(html.includes('&lt;b&gt;') && !html.includes('<b>off'));
  // Partial failure
  await User.updateOne({ _id: me.id }, { phone: '94771234567', phoneVerified: true }); sent = [];
  await as(me, 'post', '/reminders', { offerId: o.id, onDate: later, daysBefore: 1, channels: ['email', 'sms'] }).expect(201);
  const ok = channels.sms.send; let tries = 0; channels.sms.send = async (...a) => { if (++tries < 2) throw new Error('gateway down'); return ok(...a); };
  await jobs.runReminders(due); assert.equal((await Reminder.findOne()).status, 'pending');
  await jobs.runReminders(new Date(+due + 6 * 60000)); channels.sms.send = ok;
  const done = await Reminder.findOne(); assert.equal(done.status, 'sent'); assert.deepEqual(sent.map(s => s.via), ['email', 'sms']); assert.match(sent[1].text, /Min bill Rs\. 5,000/);
  // Too late to be useful
  await Reminder.updateOne({}, { status: 'pending', onDate: addDays(T, -1), sendAt: new Date(0) }); assert.equal((await jobs.runReminders()).missed, 1);
  await User.updateOne({ _id: me.id }, { phone: '', phoneVerified: false });
});

test('phone numbers are verified with a code', async () => {
  await as(me, 'post', '/notifications/phone', { phone: '+1 555 123 4567' }).expect(400);
  await as(me, 'post', '/notifications/phone', { phone: '077 123 4567' }).expect(200);
  assert.equal(sent[0].to, '94771234567'); const code = sent[0].text.match(/\d{6}/)[0];
  await as(me, 'post', '/notifications/phone', { phone: '0771234567' }).expect(429);
  await as(me, 'post', '/notifications/phone/verify', { code: code === '000000' ? '111111' : '000000' }).expect(400);
  const r = await as(me, 'post', '/notifications/phone/verify', { code }).expect(200); assert.equal(r.body.user.phoneVerified, true);
  await as(me, 'post', '/notifications/phone/verify', { code }).expect(400);
  await as(me, 'delete', '/notifications/phone').expect(200);
});

test('digest is opt-in, sent once a day, and only when there is news', async () => {
  await offer({ title: 'Fresh deal' }); await jobs.runDigest(); assert.equal(sent.length, 0);
  await as(me, 'put', '/auth/update', { notify: { digest: 'daily' } }).expect(200);
  await jobs.runDigest(); await jobs.runDigest(); assert.equal(sent.length, 1); assert.ok(sent[0].m.email.data.lines.some(l => l.includes('Fresh deal')));
  await User.updateOne({ _id: me.id }, { lastDigestOn: '' }); await Offer.updateMany({}, { firstSeenAt: new Date(0) }); await jobs.runDigest(); assert.equal(sent.length, 1);
});

test('savings log', async () => {
  await as(me, 'post', '/savings', { merchant: 'Keells', spent: 1000, saved: 2000 }).expect(400);
  await as(me, 'post', '/savings', { merchant: 'Keells', spent: 1000, saved: 200, date: addDays(T, 1) }).expect(400);
  const r = await as(me, 'post', '/savings', { merchant: 'Keells', spent: 1000, saved: 200 }).expect(201);
  const l = (await as(me, 'get', '/savings')).body.data; assert.equal(l.thisMonth, 200); assert.equal(l.months.length, 6); assert.equal(l.months[5].saved, 200);
  await as(other, 'delete', `/savings/${r.body.data._id}`).expect(404);
});

test('refresh: adds, updates, removes, and protects data when a page breaks', async () => {
  const d = (k, o = {}) => ({ externalId: k, bankId: 'boc', bank: 'BOC', merchant: k, merchantKey: k, title: k, validTo: null, source: 'boc', userId: null, ...o });
  const twelve = Array.from({ length: 12 }, (_, i) => d(`m${i}`));
  assert.equal((await service.store('boc', twelve)).added, 12);
  let r = await service.store('boc', twelve.slice(0, 11)); assert.deepEqual([r.status, r.removed], ['ok', 1]);
  r = await service.store('boc', twelve.slice(0, 2)); assert.deepEqual([r.status, r.removed], ['suspect', 0]);
  r = await service.store('boc', []); assert.deepEqual([r.status, r.removed], ['suspect', 0]);
  r = await service.store('boc', twelve.slice(0, 9), { partial: true }); assert.deepEqual([r.status, r.removed], ['partial', 0]);
  assert.equal(await Offer.countDocuments({ active: true }), 11);
  // Limits read from the detail page survive the next list refresh, until the offer changes.
  await Offer.updateOne({ externalId: 'm1' }, { minSpend: 9000, enrichedAt: new Date() });
  await service.store('boc', twelve.map(x => ({ ...x, minSpend: null }))); assert.equal((await Offer.findOne({ externalId: 'm1' })).minSpend, 9000);
  await service.store('boc', twelve.map(x => ({ ...x, title: 'changed', minSpend: null }))); assert.equal((await Offer.findOne({ externalId: 'm1' })).minSpend, null);
});

test('a refused site is reported as blocked and keeps its offers', async () => {
  await offer({ source: 'boc', bankId: 'boc' });
  const r = await service.runSource('boc', { sleep: async () => {}, get: async () => { throw new http.BlockedError('refused'); } });
  assert.equal(r.status, 'blocked'); assert.equal(await Offer.countDocuments({ active: true }), 1);
  const s = (await as(admin, 'get', '/admin/bank-sources').expect(200)).body.data; assert.equal(s.find(x => x.id === 'boc').last.status, 'blocked'); assert.equal(s.find(x => x.id === 'union').supported, false);
  await as(admin, 'post', '/admin/bank-sources/union/run').expect(400);
});

test('internal addresses are refused everywhere a user can give a URL', async () => {
  for (const u of ['http://127.0.0.1/', 'http://localhost:4000', 'http://169.254.169.254/latest', 'http://[::1]/', 'http://[::ffff:10.0.0.1]/', 'http://2130706433/', 'http://192.168.1.1', 'file:///etc/passwd', 'https://user:pw@example.com', 'nonsense']) {
    await as(me, 'post', '/trackers', { name: 'x', baseUrl: u }).expect(400);
    await as(me, 'post', '/offers/sources', { bank: 'x', cardType: 'credit', url: u }).expect(400);
  }
  await assert.rejects(http.get('http://localtest.me/', { retries: 0 }), /not public|ENOTFOUND|EAI_AGAIN/); // public name, private address
});

test('trackers: shared with the scraper, private to their owner', async () => {
  const t = (await as(me, 'post', '/trackers', { name: 'Phones', baseUrl: 'https://shop.example/phones', maxPrice: 50000 }).expect(201)).body.data;
  assert.ok(await Category.exists({ _id: t._id, active: true })); assert.equal((await as(me, 'get', '/categories/stats')).body.data[0].label, 'Phones');
  const p = await Product.create({ categoryId: t._id, title: 'Phone', currentPrice: 45000 });
  await as(me, 'get', `/products/${t._id}`).expect(200); await as(other, 'get', `/products/${t._id}`).expect(404); await as(other, 'get', `/products/history/${p._id}`).expect(404);
  await as(other, 'put', `/trackers/${t._id}`, { name: 'mine' }).expect(404); await as(me, 'put', `/trackers/${t._id}`, { active: false }).expect(200);
  await as(me, 'delete', `/trackers/${t._id}`).expect(200); assert.equal(await Product.countDocuments(), 0);
});

test('admin: permissions, manual offers, mass delete is off', async () => {
  for (const [m, u] of [['get', '/admin/users'], ['post', '/admin/scrape'], ['post', '/admin/offers'], ['post', '/admin/users/reset']]) await as(me, m, u).expect(403);
  await as(admin, 'post', '/admin/users/reset', {}).expect(403);
  await as(admin, 'put', `/admin/users/${admin.id}`, { role: 'user' }).expect(400);
  await as(admin, 'post', '/admin/offers', { bankId: 'sampath', merchant: 'Odel', title: '25% off with Visa', sourceUrl: 'javascript:alert(1)' }).expect(400);
  const o = (await as(admin, 'post', '/admin/offers', { bankId: 'sampath', merchant: 'Odel', title: '25% off with Visa', cardTypes: ['credit'], validTo: addDays(T, 5) }).expect(201)).body.data;
  assert.equal(o.discountValue, 25); assert.deepEqual(o.networks, ['visa']); assert.equal((await as(me, 'get', '/offers?bank=sampath')).body.total, 1);
  await as(admin, 'delete', `/admin/offers/${(await offer({})).id}`).expect(404); await as(admin, 'delete', `/admin/offers/${o._id}`).expect(200);
});

test('deleting an account removes its data', async () => {
  const u = await signup('leaving'), o = await offer({}); await as(u, 'post', `/offers/${o.id}/save`); await as(u, 'post', '/savings', { merchant: 'A', spent: 10, saved: 1 });
  await as(u, 'delete', '/auth/me', { password: 'nope' }).expect(400); await as(u, 'delete', '/auth/me', { password: 'password1' }).expect(200);
  for (const m of ['SavedOffer', 'Saving']) assert.equal(await require(`../src/models/${m}`).countDocuments({ userId: u.id }), 0); assert.equal(await User.countDocuments({ _id: u.id }), 0);
});

test('cron needs its secret; errors are clean', async () => {
  await api.post('/api/cron/digest').expect(401); await api.post('/api/cron/digest').set('Authorization', 'Bearer wrong').expect(401);
  await api.post('/api/cron/digest').set('Authorization', 'Bearer test-cron-secret-123').expect(202); await api.post('/api/cron/nope').set('Authorization', 'Bearer test-cron-secret-123').expect(404);
  await api.post('/api/auth/login').set('Content-Type', 'application/json').send('{bad').expect(400); await api.get('/api/nope').expect(404); await api.get('/api/health').expect(200);
});

test('migration keeps version 1 trackers and offers, and can run twice', async () => {
  const db = require('mongoose').connection.db, migrate = require('../scripts/migrate-v2'), userId = (await User.findById(me.id))._id;
  await db.collection('trackers').insertOne({ userId, name: 'Old', baseUrl: 'https://a.example', keywords: ['x'] });
  await db.collection('offers').insertOne({ shop: 'Odel', bank: 'BOC', cardType: 'credit', title: '10% off', expiresAt: new Date('2030-01-02') });
  assert.deepEqual(await migrate(db), { trackers: 1, categories: 0, offers: 1 }); assert.deepEqual(await migrate(db), { trackers: 0, categories: 0, offers: 0 });
  assert.equal((await as(me, 'get', '/trackers')).body.data[0].name, 'Old'); assert.equal((await as(me, 'get', '/offers?bank=boc')).body.data[0].validTo, '2030-01-02');
  await db.collection('users').updateOne({ _id: userId }, { $push: { cards: { bank: 'HNB', card: 'Visa' } } }); // v1 free-text card
  await as(me, 'put', '/auth/update', { name: 'Still works' }).expect(200);
});

test('the API page lists every route', () => {
  const listed = new Set(require('../src/data/endpoints').map(e => `${e.method} ${e.path}`)), fs = require('fs'), path = require('path');
  for (const f of fs.readdirSync(path.join(__dirname, '../src/routes'))) {
    for (const l of require(`../src/routes/${f}`).stack.filter(l => l.route)) for (const m of Object.keys(l.route.methods)) { const k = `${m.toUpperCase()} /api/${f.replace('.js', '')}${l.route.path === '/' ? '' : l.route.path}`; assert.ok(listed.delete(k), `missing: ${k}`); }
  }
  listed.delete('GET /api/health'); assert.deepEqual([...listed], []);
});

test('shops you follow: best card today, a better day later, and per-person lists', async () => {
  await offer({ title: '10% off', discountValue: 10 });
  await offer({ title: '30% off', bankId: 'boc', bank: 'BOC', source: 'boc', cardTypes: ['debit'], discountValue: 30, validDates: [addDays(T, 3)], validFrom: addDays(T, 3), validTo: addDays(T, 3), image: 'https://cdn.example/keells.png' });
  await as(me, 'post', '/shops', { merchant: 'KEELLS Super' }).expect(201); await as(me, 'post', '/shops', { merchant: 'Keells' }).expect(201);
  const h = (await as(me, 'get', '/offers/home')).body.data;
  assert.equal(h.shops.length, 1); assert.equal(h.shops[0].today.title, '10% off'); assert.equal(h.shops[0].later.bestDate, addDays(T, 3)); assert.equal(h.shops[0].logo, 'https://cdn.example/keells.png');
  assert.equal(h.shops[0].today.logo, 'https://cdn.example/keells.png', 'HNB offer borrows the shop logo');
  assert.equal((await as(other, 'get', '/shops')).body.data.length, 0);
  const c = (await as(me, 'get', '/offers/compare?merchant=keells&amount=10000')).body.data;
  const auto = (await as(me, 'get', '/offers/compare?merchant=keells&amount=10000&date=auto')).body.data;
  assert.equal(auto.date, T); assert.equal(auto.best.saving, 1000); assert.equal(auto.bestAnyDay.saving, 3000); assert.equal(auto.perCard.find(x => !x.best).next.bestDate, addDays(T, 3));
  assert.equal(c.following, true); assert.equal(c.days.length, 14); assert.equal(c.days[0].best.saving, 1000); assert.equal(c.days[3].best.saving, 3000); assert.equal(c.days[4].best.saving, 1000);
  await as(me, 'delete', '/shops/keells').expect(200); assert.equal((await as(me, 'get', '/shops')).body.data.length, 0);
});

const SUB = { endpoint: 'https://fcm.googleapis.com/fcm/send/abc123', keys: { p256dh: 'B'.repeat(87), auth: 'a'.repeat(22) } };
test('phone notifications: real push services only, reminders, dead devices, new offers at followed shops', async () => {
  const { transport } = require('../src/notify/push'), pushed = []; let fail = null;
  transport.send = async (s, body) => { if (fail) throw Object.assign(new Error('gone'), { statusCode: fail }); pushed.push(JSON.parse(body)); };
  const key = (await as(me, 'get', '/notifications/push')).body.data.key; assert.ok(key.length > 80); assert.equal((await as(other, 'get', '/notifications/push')).body.data.key, key);
  for (const endpoint of ['http://127.0.0.1/x', 'https://evil.example/fcm.googleapis.com', 'https://fcm.googleapis.com.evil.example/', 'https://fcm.googleapis.com:8443/x']) await as(me, 'post', '/notifications/push', { ...SUB, endpoint }).expect(400);
  const o = await offer({});
  await as(me, 'post', '/reminders', { offerId: o.id, onDate: T, channels: ['push'] }).expect(400);
  await as(other, 'post', '/notifications/push', SUB).expect(201); await as(me, 'post', '/notifications/push', SUB).expect(201);
  assert.equal((await as(other, 'get', '/notifications')).body.data.devices, 0, 'a device belongs to one person');
  const acc = (await as(me, 'get', '/auth/me')).body.user; assert.equal(acc.devices, 1); assert.equal(acc.push, undefined); assert.ok(acc.notify.channels.includes('push'));
  const r = (await as(me, 'post', '/reminders', { offerId: o.id, onDate: T, channels: ['push'] }).expect(201)).body.data;
  await jobs.runReminders(new Date(Date.now() + 864e5 * 0 + new Date(r.sendAt).getTime() - Date.now() + 1000)); assert.match(pushed[0].title, /Keells/); assert.equal(pushed[0].url, `/offers?offer=${o._id}`);
  await as(me, 'post', '/shops', { merchant: 'Keells' }); await jobs.runShopNews(); pushed.length = 0;
  await jobs.runShopNews(); assert.equal(pushed.length, 0, 'nothing new, nothing sent');
  await offer({ title: '35% off', discountValue: 35, firstSeenAt: new Date(Date.now() + 1000) }); await jobs.runShopNews(); assert.equal(pushed.length, 1); assert.match(pushed[0].body, /35% off/);
  fail = 410; await as(me, 'post', '/notifications/test', { channel: 'push' }).expect(502); assert.equal((await as(me, 'get', '/notifications')).body.data.devices, 0);
  await as(me, 'delete', '/shops/keells');
});

test('visitors can try a comparison without an account', async () => {
  await offer({}); await offer({ title: '90% secret', discountValue: 90, userId: me.id });
  const s = (await api.get('/api/public/summary').expect(200)).body.data; assert.equal(s.offers, 1); assert.equal(s.shops[0].key, 'keells');
  const c = (await api.post('/api/public/compare').send({ merchant: 'Keells', amount: 5000, cards: [HNB] }).expect(200)).body.data;
  assert.equal(c.best.saving, 1000); assert.equal(c.best.userId, undefined); assert.equal(c.cards.length, 1);
  await api.post('/api/public/compare').send({ merchant: 'Keells', cards: [] }).expect(400);
  await api.post('/api/public/compare').send({ merchant: 'Keells', cards: [{ bankId: { $ne: 1 } }] }).expect(400);
  await api.get('/api/offers/home').expect(401);
});
