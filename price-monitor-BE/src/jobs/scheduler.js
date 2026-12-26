const cron = require('node-cron');
const offers = require('../offers/service');
const scraperService = require('../services/scraperService');
const { runReminders, runDigest, runShopNews } = require('../notify/jobs');

const JOBS = {
  scrape: async () => ({ offers: await offers.runAll(), news: await runShopNews(), prices: await scraperService.runAllActiveScrapers() }),
  reminders: runReminders,
  digest: runDigest
};
const running = new Set();

async function run(name) {
  if (running.has(name)) return null;
  running.add(name);
  try { return await JOBS[name](); } finally { running.delete(name); }
}
// Starts a job without waiting for it. Returns false when it is already running.
function start(name) {
  if (running.has(name)) return false;
  run(name).then(r => console.log(`Job ${name} finished`, JSON.stringify(r).slice(0, 2000))).catch(e => console.error(`Job ${name} failed:`, e));
  return true;
}

function schedule() {
  const timezone = process.env.TIMEZONE || 'Asia/Colombo';
  const plan = { scrape: process.env.SCRAPE_CRON || '0 6 * * *', reminders: '* * * * *', digest: process.env.DIGEST_CRON || '30 8 * * *' };
  const tasks = Object.entries(plan).map(([name, expr]) => {
    if (!cron.validate(expr)) throw new Error(`Invalid schedule for ${name}: ${expr}`);
    return cron.schedule(expr, () => { run(name).catch(e => console.error(`Job ${name} failed:`, e)); }, { timezone });
  });
  console.log('Schedules:', JSON.stringify(plan), timezone);
  return () => tasks.forEach(t => t.stop());
}

module.exports = { run, start, schedule, isRunning: n => running.has(n), names: Object.keys(JOBS) };
