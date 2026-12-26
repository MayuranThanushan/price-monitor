// Moves version 1 data to the version 2 layout. Safe to run more than once; nothing is deleted.
// Back up first: mongodump --uri "$MONGODB_URI"
require('dotenv').config();
const mongoose = require('mongoose');
const connectDB = require('../src/config/db');
const { BANKS } = require('../src/offers/banks');
const { merchantKey, parseCategory } = require('../src/offers/parse');

async function migrate(db) {
  const out = { trackers: 0, categories: 0, offers: 0 };
  for await (const c of db.collection('categories').find({ baseUrl: { $exists: false }, url: { $exists: true } })) {
    await db.collection('categories').updateOne({ _id: c._id }, { $set: { baseUrl: c.url } });
    out.categories++;
  }
  // v1 kept trackers in a second collection that the price scraper could not store results for.
  for await (const t of db.collection('trackers').find({})) {
    const r = await db.collection('categories').updateOne({ _id: t._id }, { $setOnInsert: { userId: t.userId, label: t.name, baseUrl: t.baseUrl, keywords: (t.keywords || []).slice(0, 10), maxPrice: t.maxPrice ?? null, active: t.active !== false, createdAt: t.createdAt, updatedAt: new Date() } }, { upsert: true });
    out.trackers += r.upsertedCount;
  }
  for await (const o of db.collection('offers').find({ source: { $exists: false } })) {
    const bank = BANKS.find(b => [b.name, b.short, b.id].some(n => n.toLowerCase() === String(o.bank || '').toLowerCase().trim())), shop = o.shop || o.title;
    await db.collection('offers').updateOne({ _id: o._id }, { $set: { source: 'manual', externalId: String(o._id), bankId: bank?.id || 'unknown', merchant: shop, merchantKey: merchantKey(shop), category: parseCategory('', `${shop} ${o.title}`), cardTypes: o.cardType === 'credit' || o.cardType === 'debit' ? [o.cardType] : ['credit', 'debit'], validTo: o.expiresAt ? new Date(o.expiresAt).toISOString().slice(0, 10) : null, active: true, userId: null, firstSeenAt: o.createdAt || new Date(), networks: [], tiers: [], validDates: [], weekdays: [], monthDays: [] } });
    out.offers++;
  }
  return out;
}
module.exports = migrate;

if (require.main === module) {
  connectDB().then(() => migrate(mongoose.connection.db)).then(r => console.log('Moved:', r)).catch(e => { console.error(e.message); process.exitCode = 1; }).finally(() => mongoose.disconnect());
}
