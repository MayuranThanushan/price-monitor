require('dotenv').config();
const mongoose = require('mongoose');
const app = require('./app');
const connectDB = require('./config/db');
const jobs = require('./jobs/scheduler');
const ScrapeRun = require('./models/ScrapeRun');

const PORT = process.env.PORT || 4000;
// Render and Railway announce the public address themselves.
const { RENDER_EXTERNAL_URL, RAILWAY_PUBLIC_DOMAIN } = process.env;
if (!process.env.APP_URL && app.hasWebsite) process.env.APP_URL = RENDER_EXTERNAL_URL || (RAILWAY_PUBLIC_DOMAIN ? `https://${RAILWAY_PUBLIC_DOMAIN}` : `http://localhost:${PORT}`);
(async () => {
  if (!process.env.JWT_SECRET || (process.env.NODE_ENV === 'production' && process.env.JWT_SECRET.length < 32)) throw new Error('JWT_SECRET must be set (32 characters or more in production). Run: npm run set-jwt-secret');
  await connectDB();
  const server = app.listen(PORT, () => console.log(app.hasWebsite ? `Price Monitor is running at ${process.env.APP_URL}` : `Server listening on port ${PORT}`));
  const stopJobs = process.env.DISABLE_SCHEDULER === 'true' ? () => {} : jobs.schedule();
  // Catch up when today's run was missed: a new database, or a home computer that was switched off.
  if (process.env.SCRAPE_ON_START !== 'false' && process.env.DISABLE_SCHEDULER !== 'true' && !(await ScrapeRun.exists({ createdAt: { $gt: new Date(Date.now() - 20 * 3600000) } }))) jobs.start('scrape');
  const stop = () => { stopJobs(); server.close(() => mongoose.disconnect().finally(() => process.exit(0))); setTimeout(() => process.exit(1), 10000).unref(); };
  process.on('SIGTERM', stop);
  process.on('SIGINT', stop);
})().catch(e => { console.error('Could not start:', e.message); process.exit(1); });
