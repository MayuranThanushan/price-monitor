// Lets an outside scheduler run the jobs on hosts that put the server to sleep.
const crypto = require('crypto');
const router = require('express').Router();
const jobs = require('../jobs/scheduler');

const digest = s => crypto.createHash('sha256').update(s).digest();
router.post('/:job', (req, res) => {
  const secret = process.env.CRON_SECRET || '', given = (req.headers.authorization || '').replace(/^Bearer /, '');
  if (secret.length < 16 || !crypto.timingSafeEqual(digest(secret), digest(given))) return res.status(401).json({ ok: false, error: 'Unauthorized' });
  if (!jobs.names.includes(req.params.job)) return res.status(404).json({ ok: false, error: 'Unknown job' });
  const started = jobs.start(req.params.job);
  res.status(202).json({ ok: true, started });
});

module.exports = router;
