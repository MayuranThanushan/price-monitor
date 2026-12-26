// Usage: npm run scrape            every bank
//        npm run scrape -- hnb boc only these
require('dotenv').config();
const mongoose = require('mongoose');
const connectDB = require('../src/config/db');
const service = require('../src/offers/service');

(async () => {
  await connectDB();
  const ids = process.argv.slice(2);
  const rows = ids.length ? await Promise.all(ids.map(id => service.runSource(id).catch(e => ({ source: id, status: 'error', message: e.message })))) : (await service.runAll()).summary;
  console.table(rows.map(({ source, status, count, added, removed, message }) => ({ source, status, count, added, removed, message })));
})().catch(e => { console.error(e.message); process.exitCode = 1; }).finally(() => mongoose.disconnect());
