require('dotenv').config();
const mongoose = require('mongoose');
const app = require('./app');
const connectDB = require('./config/db');
const jobs = require('./jobs/scheduler');
const Offer = require('./models/Offer');

const PORT = process.env.PORT || 4000;
(async () => {
  if (!process.env.JWT_SECRET || (process.env.NODE_ENV === 'production' && process.env.JWT_SECRET.length < 32)) throw new Error('JWT_SECRET must be set (32 characters or more in production). Run: npm run set-jwt-secret');
  await connectDB();
  const server = app.listen(PORT, () => console.log(`Server listening on port ${PORT}`));
  const stopJobs = process.env.DISABLE_SCHEDULER === 'true' ? () => {} : jobs.schedule();
  // Fill an empty database straight away instead of waiting for tomorrow's run.
  if (process.env.SCRAPE_ON_EMPTY !== 'false' && process.env.DISABLE_SCHEDULER !== 'true' && !(await Offer.exists({}))) jobs.start('scrape');
  const stop = () => { stopJobs(); server.close(() => mongoose.disconnect().finally(() => process.exit(0))); setTimeout(() => process.exit(1), 10000).unref(); };
  process.on('SIGTERM', stop);
  process.on('SIGINT', stop);
})().catch(e => { console.error('Could not start:', e.message); process.exit(1); });
